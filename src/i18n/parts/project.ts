/**
 * Translations for the "project" area.
 *
 * One file per area so several people (or agents) can add strings at once
 * without ever touching the same file. `parts/index.ts` merges them all.
 *
 * Rules:
 *  - the key set of `fr` and `en` must match exactly — a test enforces it;
 *  - keys are `project.something`, so an area can never collide with another;
 *  - placeholders are `{name}`.
 */
export const project = {
  fr: {
    // ---- documents ----
    'project.docDownload': 'Télécharger…',
    'project.docOverflow':
      'Dans « {name} », le contenu dépasse de la page {pages} : il serait coupé à l’impression. Clic droit sur le document › « Ajuster à la page », ou demandez une page de plus.',
    'project.docOverflowMany':
      'Dans « {name} », le contenu dépasse des pages {pages} : il serait coupé à l’impression. Clic droit sur le document › « Ajuster à la page », ou demandez une page de plus.',
    'project.docFit': 'Ajuster à la page',
    'project.docFitting': 'Ajustement à la page…',
    'project.docFitMeasuring': 'Mesure du dépassement…',
    'project.docFitDone': '« {name} » tient maintenant dans sa page.',
    'project.docFitCloser':
      '« {name} » dépasse encore de {px} px (page {pages}). Relancez « Ajuster à la page » depuis le clic droit, ou raccourcissez le texte.',
    'project.docFitRejected':
      'L’ajustement n’a pas fait tenir « {name} » dans sa page : le document est resté tel quel. Raccourcissez le texte ou demandez une page de plus.',
    'project.docFitNothing': 'Rien ne dépasse de « {name} » : il n’y avait rien à ajuster.',
    'project.docFitFailed': 'L’ajustement de « {name} » a échoué : le document est resté tel quel.',
    'project.docUltraSkipped':
      'Motion Ultra ne s’applique pas aux documents : une page imprimée ne bouge pas. Le document est généré sans.',
    'project.docPictureMissing':
      'Aucune image n’a pu être trouvée pour ce document ({reason}) : une composition de formes en tient lieu.',
    'project.exportDocsOnly':
      'Ce projet ne contient que des documents : ils se téléchargent un par un, avec leur bouton « Télécharger ».',
    'project.exportDocsSkipped': 'Les documents ne sont pas inclus dans le projet React : utilisez leur bouton « Télécharger ».',
    // ---- toolbar ----
    'project.back': 'Retour',
    'project.linkTitle': 'Relier les écrans entre eux',
    'project.modifyTitle': 'Cliquez un élément dans un écran, puis décrivez le changement — sans écrire de code',
    'project.interactTitle': 'Rendre tous les écrans interactifs (boutons cliquables, animations)',
    'project.annotateTitle': 'Découper une zone d’un écran et l’envoyer au chat comme référence numérotée',
    'project.frameTitle': 'Afficher ou masquer le cadre iPhone sur les écrans mobiles',
    'project.frameNeedsMobile': 'Aucun écran mobile dans ce projet — le cadre iPhone n’a rien à entourer',
    'project.systemTitle': 'Système de design en direct — vos tokens DESIGN.md, et de quoi les recolorer',
    'project.demoTitle': 'Lancer le prototype — suit les liens que vous avez posés',
    // Le menu de débordement de la barre d'outils, sous md. Court par nécessité :
    // il partage la rangée avec trois boutons sur un écran de 390px.
    'project.moreTools': 'Plus',
    'project.moreToolsTitle': 'Les autres outils du canevas — interaction, annotation, cadre, système, démo, export',
    'project.autoLink': 'Proposer des liens',
    'project.autoLinkFrom': 'Depuis quel écran',
    'project.autoLinkWorking': 'Lecture de l’écran…',
    'project.autoLinkNeedsScreens': 'Il faut au moins deux écrans pour lier quoi que ce soit.',
    'project.autoLinkTitle': 'Liens proposés',
    'project.autoLinkBlurb': 'Décochez ce qui vous semble faux. Rien n’est écrit tant que vous n’avez pas validé.',
    'project.autoLinkApply': 'Créer les {count} liens',
    'project.autoLinkApplyOne': 'Créer le lien',
    'project.autoLinkNone': 'Aucun lien évident à proposer sur cet écran.',
    'project.autoLinkNoneWhy': 'Rien n’a été trouvé qui désigne un autre écran de façon nette — ni lien écrit par le modèle, ni libellé qui reprenne les mots d’un autre écran. Le mode Lien reste là pour les poser à la main.',
    'project.autoLinkUnnamed': 'élément sans libellé',
    'project.autoLinkWhyHref': 'le lien écrit dans l’écran désigne cette page',
    'project.autoLinkWhyPrompt': 'le libellé reprend les mots de l’écran cible',
    'project.autoLinkWhyContent': 'le libellé se retrouve dans le contenu de l’écran cible',
    'project.demoFlow': 'Dérouler',
    'project.demoFlowTitle': 'Parcourir les écrans dans l’ordre, sans avoir à les relier',
    'project.webExportPng': 'Exporter en image PNG (page entière)',
    'project.webExportPptx': 'Exporter en PowerPoint',
    'project.webExporting': 'Export de « {name} »…',
    'project.webExportingSlide': 'Diapositive {n} sur {total}…',
    'project.webExportedPng': 'Image téléchargée : {file}.',
    'project.webExportedPptx': 'PowerPoint téléchargé : {file} ({count} diapositives, texte modifiable).',
    'project.webExportFailed': 'L’export n’a pas abouti : {error}',
    'project.exportTitle': 'Exporter un projet Vite + React + Tailwind prêt à lancer',

    // ---- export menu ----
    'project.exportHeading': 'Projet exécutable (.zip)',
    'project.exportShadcn': 'Prêt pour shadcn',
    'project.exportShadcnHint': 'Tokens de thème issus de DESIGN.md ; « npx shadcn add » fonctionne',
    'project.exportPlain': 'Tailwind seul',
    'project.exportPlainHint': 'Tailwind + composants d’interface embarqués',
    'project.exportDaisy': 'daisyUI',
    'project.exportDaisyHint': 'Tailwind + le plugin daisyUI',

    // ---- links panel ----
    'project.links': 'Liens',
    'project.done': 'Terminé',
    'project.closeLinkMode': 'Quitter le mode Lier',
    'project.noLinks': 'Aucun lien pour l’instant. Cliquez un bouton dans un écran pour en créer un.',
    'project.centerOnLink': 'Centrer le canevas sur ce lien',
    'project.missingTarget': '(écran manquant)',
    'project.onScreen': 'sur {name}',
    'project.deleteLink': 'Supprimer le lien',
    'project.deleteLinkOn': 'Supprimer le lien sur {name}',

    // ---- link target picker ----
    'project.linkKicker': 'Lien',
    'project.linkElement': '« {label} »',
    'project.thisElement': 'Cet élément',
    'project.linkQuestion': 'vers quel écran ?',
    'project.linkHelp': 'En mode démo, un clic sur cet élément ouvre l’écran choisi.',
    'project.linkNoOther': 'Ajoutez un autre écran pour pouvoir créer un lien.',

    // ---- composer ----
    'project.format': 'Format',
    'project.designChip': 'Design',
    'project.designTitle': 'Gérer DESIGN.md',
    'project.redesignChip': 'Nouvelle direction',
    'project.redesignTitle':
      'Les écrans de ce projet suivent tous la même direction. Cochez pour que ce prompt en écrive une nouvelle — elle s’appliquera aux écrans suivants.',
    'project.redesignOnTitle':
      'Ce prompt va redéfinir la direction du projet. La case se décochera toute seule après la génération.',
    'project.museToggle': 'Muse — inspiration, direction artistique et vraie copie',
    'project.museHint':
      'Essayez Muse : elle cherche des références, écrit une direction artistique et remplace le faux texte par de vrais contenus. Cliquez pour l’activer.',
    // ---- composer: screenshots of an existing site ----
    'project.siteAttach': 'Joindre un site ou un document existant',
    'project.siteAttachShort': 'Site ou document',
    'project.siteAttachTitle':
      'Joindre ce que vous voulez reproduire ou refondre : des captures d’un site (ou sa page .html, ou un .zip du site), ou un document PowerPoint (.pptx), Word (.docx) ou PDF. Vous pouvez aussi les coller dans le champ ou les déposer sur la barre.',
    'project.sitePlaceholder': 'Précisez si besoin (quelle page, ce qui compte)… ou générez directement',
    'project.siteModeLabel': 'Que faire de ce site',
    'project.siteReproduce': 'Reproduire',
    'project.siteRedesign': 'Refonte',
    'project.siteReproduceHint':
      'Même mise en page, mêmes textes, mêmes couleurs. Muse et la direction du projet ne s’appliquent pas.',
    'project.siteRedesignHint':
      'Mêmes contenus, nouveau design : celui de la direction du projet, ou de Muse si elle est active.',
    'project.siteEditHint': 'Captures jointes comme références : dites ce qu’il faut en reprendre.',
    'project.siteShotN': 'Capture {n}',
    'project.siteShotParts': 'Page longue, découpée en {count} morceaux pour rester lisible',
    'project.siteRemove': 'Retirer cette capture',
    'project.siteRemoveN': 'Retirer la capture {n}',
    'project.siteReading': 'Lecture de la capture…',
    'project.siteDefaultReproduce': 'Reproduis ce site',
    'project.siteDefaultRedesign': 'Refonte graphique de ce site',
    'project.siteNotImage':
      'Fichiers acceptés : images PNG, JPEG, WebP ou GIF, une page .html ou un .zip du site, ou un document .pptx, .docx ou .pdf. Les anciens .ppt et .doc sont à enregistrer d’abord au format récent.',
    'project.docAlone': 'Un document se joint seul : retirez ce qui est déjà joint pour en mettre un autre.',
    'project.docUnreadable': 'Ce document n’a pas pu être lu : vérifiez qu’il s’ouvre bien, ou joignez-en une capture.',
    'project.docPassword': 'Ce PDF est protégé par un mot de passe : enregistrez-en une copie sans mot de passe.',
    'project.docTooBig': 'Ce PDF dépasse 25 Mo.',
    'project.docEmpty': 'Ce document n’a aucune page à montrer.',
    'project.docShotPages': 'Document {kind} — {count} page(s)',
    'project.docApprox':
      'Ce {kind} contient {count} élément(s) que Mocky ne sait pas redessiner tel quel (graphique, SmartArt, forme spéciale) : ils apparaîtront comme des blocs. Pour une copie fidèle, exportez-le en PDF depuis PowerPoint ou Word et joignez le PDF à la place.',
    'project.docDefaultReproduce': 'Reproduis ce document',
    'project.docDefaultRedesign': 'Refonte graphique de ce document',
    'project.siteTooLarge': 'Ce fichier dépasse 30 Mo : ce n’est sans doute ni une capture d’écran ni un site.',
    'project.siteFull': 'Assez de captures pour une demande : 4 au plus, et 8 morceaux de page en tout.',
    'project.siteUnreadable': 'Cette image n’a pas pu être lue.',
    // ---- Muse: a picture linked in the Inspiration field ----
    'project.museLinkNoVision':
      'Le modèle de texte ne voit pas les images : de l’image d’inspiration, Muse n’a gardé que les couleurs.',
    'project.museLinkTooLarge': 'L’image d’inspiration dépasse 15 Mo : Muse ne l’a pas utilisée.',
    'project.briefVideoBlocked':
      'La vidéo {url} ne peut pas être lue dans l’aperçu (seules les vidéos de Mocky le peuvent) : importez-la dans la médiathèque pour l’intégrer.',
    'project.briefScriptBlocked':
      'La bibliothèque {url} ne peut pas être chargée dans l’aperçu : l’écran a été construit avec les composants de Mocky.',
    'project.briefImagesUnused':
      '{count} image(s) imposée(s) par le brief sur {total} n’apparaissent pas dans l’écran : {list}. Demandez une retouche qui les utilise.',
    'project.briefMediaHint':
      '{count} image(s) imposée(s) par le brief : elles seront utilisées telles quelles, sans image générée par Muse ou Motion Ultra. Si la page en oublie, un passage de correction au plus suivra (un appel de modèle en plus).',
    'project.briefMediaBlocked':
      '{count} vidéo(s) ou bibliothèque(s) hébergée(s) ailleurs ne pourront pas être chargées dans l’aperçu.',
    'project.briefFixed':
      'Un passage de correction a ajouté ce que le brief imposait et que la première version avait omis ({fixed} point(s)).',
    'project.cropProblem':
      '« {screen} » : la découpe {crop} ne peut pas être dessinée ({problem}). Vérifiez ses coordonnées et la taille de la planche dans le brief.',
    'project.interactEditLoss': 'La retouche de « {name} » a retiré : {what}. « Revenir » restaure la version précédente.',
    'project.interactLossComponents': 'des interactions ({list})',
    'project.interactLossPictures': '{count} adresse(s) d’image',
    'project.interactLossIds': 'des ancres ({list})',
    'project.interactUnused':
      'Le brief décrit des gestes ou des transitions, mais l’écran n’utilise aucun composant d’interaction de Mocky : les interactions ont été écrites à la main ou omises.',
    'project.museLinkUnreadable': 'L’image d’inspiration n’a pas pu être lue : Muse ne l’a pas utilisée.',
    'project.museLinkOnlyFirst': 'Plusieurs images d’inspiration : Muse s’inspire de la première seulement.',
    'project.museLinkDirection':
      'La direction du projet a été refaite d’après l’image d’inspiration : les prochains écrans la suivront.',
    'project.museLinkFallback':
      'Muse n’a pas pu écrire la direction : seules les couleurs de l’image d’inspiration ont été reprises, et l’écran suit l’image pour le reste.',
    'project.museLinkDossierBlind':
      'Le modèle de Muse ne voit pas les images : la direction vient des couleurs mesurées sur l’image d’inspiration, et l’écran suit l’image pour le reste.',
    'project.siteSourceFailed': 'Cette page n’a pas pu être affichée : vérifiez qu’elle s’ouvre dans un navigateur, ou joignez-en une capture.',
    'project.siteZipNoPage': 'Ce .zip ne contient aucune page .html.',
    'project.siteZipUnsupported':
      'Ce .zip ne peut pas être lu ici (chiffré, trop volumineux une fois décompressé, ou d’un format rare). Recompressez le dossier du site en .zip standard.',
    'project.siteNoVision':
      'Le modèle actif ne lit pas les images : il ne pourrait pas voir les captures. Choisissez un modèle avec vision dans Réglages.',
    'project.siteUltraSkipped':
      'Motion Ultra n’est pas appliqué à un écran fait d’après un site : son storyboard inventerait des sections que le site a déjà.',
    'project.siteMuseSkipped':
      'Le contenu du site n’a pas pu être lu : Muse n’a pas tourné, pour ne pas inventer un autre produit. La refonte suit la direction du projet.',
    'project.sitePicturesMissing':
      '{missing} image(s) du site sur {total} sans remplaçante ({reason}) : un bloc de couleur tient leur place.',
    'project.siteRegenGone':
      'Cet écran a été fait d’après des captures qui ne sont plus en mémoire — elles ne sont jamais enregistrées. Joignez-les de nouveau au composer pour le refaire.',
    'project.composerEdit_one': 'Décrivez le changement à appliquer à l’écran sélectionné…',
    'project.composerEdit_other': 'Décrivez le changement à appliquer aux {count} écrans sélectionnés…',
    'project.stopTitle': 'Annuler la génération en cours — les appels au modèle sont coupés, rien de plus n’est dépensé',
    'project.stopFilmTitle': 'Annuler le film en cours de fabrication — la page reste telle qu’elle est',
    'project.clearSelection': 'tout désélectionner',
    'project.removeFromSelection': 'Retirer de la sélection',
    'project.removeFromSelectionOf': 'Retirer « {name} » de la sélection',

    // ---- annotation references ----
    'project.refAttached': 'Référence [{n}] — jointe au modèle',
    'project.refAlt': 'référence {n}',
    'project.removeRef': 'Retirer la référence',
    'project.removeRefN': 'Retirer la référence {n}',

    // ---- busy & brief ----
    'project.busyMuse': 'Muse…',
    'project.busyAuto': 'Jev choisit les options…',
    'project.busyDiagram': 'Choix du schéma…',
    'project.autoChose': 'Auto : Jev a activé {list}.',
    'project.autoChoseNone': 'Auto : Jev n’a activé aucune option pour cette demande.',
    'project.autoByText': 'Jev n’a pas répondu ; le modèle de texte a choisi à sa place.',
    'project.autoFailed': 'Auto : Jev n’a pas pu choisir les options ({error}). Vos réglages manuels ont été utilisés.',
    'project.busyPlanning': 'Planification…',
    'project.busySite': 'Lecture du site…',
    'project.busySitePictures': 'Images du site…',
    'project.busyDocPicture': 'Image du document…',
    'project.busyDesign': 'Direction…',
    'project.museStageDossier': 'Inspiration & rédaction du dossier…',
    'project.museStageReading': 'Lecture de {site}…',
    'project.museStageDistilling': 'Analyse des sites lus…',
    'project.museReadOk': 'Sites d’inspiration lus : {list}.',
    'project.museReadSeen': '{site} (par capture)',
    'project.museReadFailed': 'Non lus : {list}.',
    'project.museStageInspiration': 'Génération de l’image d’inspiration…',
    'project.museStageHero': 'Génération de l’image héro…',
    'project.museStageStock': 'Recherche de photos libres de droits…',
    'project.imageSource': 'Images',
    'project.imageSourceAi': 'IA',
    'project.imageSourceAiTitle': 'Les images de Muse et de Motion Ultra sont générées par le modèle d’image configuré',
    'project.imageSourceStock': 'Libres',
    'project.imageSourceStockTitle':
      'Les images de Muse et de Motion Ultra sont de vraies photos libres de droits (Pexels, Pixabay), trouvées d’après le sujet de chaque image — gratuites, rien n’est généré',
    'project.imageSourceNone': 'Aucune',
    'project.imageSourceNoneTitle':
      'Aucune nouvelle image : rien n’est généré ni pris dans les banques libres. Les images déjà utilisées dans le projet restent proposées à l’écran.',
    'project.docImage': 'Image',
    'project.docImageNone': 'Sans image',
    'project.docImageNoneTitle': 'Le document est composé de formes et de couleurs, sans photo — rien n’est cherché ni généré',
    'project.docImageAi': 'Générée',
    'project.docImageAiTitle': 'Une image est générée pour le document par le modèle d’image configuré (peut être payant)',
    'project.docImageStock': 'Photo libre',
    'project.docImageStockTitle': 'Une vraie photo libre de droits (Pexels, Pixabay) est trouvée d’après le sujet du document — gratuite, rien n’est généré',
    'project.museStageMedia': 'Lecture de votre média (palette, ambiance)…',

    // ---- Motion Ultra (réglage projet, pause dans le composer) ----
    'project.designFollowed': 'La direction suit la modification : {changes}. Le panneau Design System et les prochains écrans utilisent ces couleurs.',
    // ---- nouvelle direction en cours de route (lib/redirection.ts) ----
    'project.redirectWriting': 'Nouvelle direction artistique en cours d’écriture, puis l’écran est restylé…',
    'project.redirectDone': 'Nouvelle direction artistique appliquée à {count} écran(s) et enregistrée pour le projet : les prochains écrans la suivront. Le panneau Design System peut remettre l’ancienne.',
    'project.redirectClose': 'Nouvelle direction appliquée à {count} écran(s), mais sa palette reste proche de l’ancienne. Précisez les couleurs voulues (« fond noir, accent jaune ») pour aller plus loin.',
    // ---- token propagation (lib/tokenPropagate.ts) ----
    'project.tokens.offer': '{n} écran(s) utilisent encore l’ancienne valeur : {changes}.',
    'project.tokens.color': '{label} {from} → {to}',
    'project.tokens.font': 'police {label} {from} → {to}',
    'project.tokens.role.display': 'des titres',
    'project.tokens.role.body': 'du texte',
    'project.tokens.near': '{n} couleur(s) proches mais différentes resteront telles quelles : seule la valeur exacte est remplacée.',
    'project.tokens.apply': 'Appliquer aux écrans',
    'project.tokens.applying': 'Application…',
    'project.tokens.dismiss': 'Ignorer',
    'project.tokens.applied': '{n} écran(s) mis à jour. « Annuler » sur un écran revient à son état précédent.',
    'project.tokens.appliedSome': '{n} écran(s) mis à jour, {skipped} laissé(s) tel(s) quel(s) : modifié(s) entre-temps, en cours de travail, ou réécriture illisible.',
    'project.designFollowedOne': '{label} {from} → {to}',
    'project.autoReverted': '« {name} » ne s’affichait plus après la dernière modification et la réparation automatique n’y est pas arrivée : l’écran a été remis à sa version précédente, sans appel supplémentaire. « Revenir à la version précédente » rouvre la version cassée si vous voulez repartir d’elle.',
    'project.ultraChip': 'Motion Ultra',
    'project.ultraPaused': 'en pause',
    'project.ultraEnableTitle':
      'Activer Motion Ultra pour ce projet : chaque nouvel écran est storyboardé, illustré par une série d’images générées ensemble et mis en mouvement (fonds vivants, verre, typographie géante).',
    'project.ultraActiveTitle':
      'Motion Ultra est actif pour ce projet. Cliquez pour le mettre en pause pour les prochaines générations.',
    'project.ultraPausedTitle':
      'Motion Ultra est en pause dans ce composer — les prochains écrans seront générés normalement. Cliquez pour le reprendre.',
    'project.ultraCountTitle': '{count} images générées par écran — environ {minutes} min d’attente en plus, et {count} images facturées par votre fournisseur.',
    'project.ultraDisable': 'Désactiver Motion Ultra pour ce projet',
    'project.ultraCost': '≈ +{minutes} min',
    'project.ultraVideo': 'Fond vidéo',
    'project.ultraVideoCost': '+1–3 min',
    'project.ultraVideoTitle': 'Une section de chaque nouvel écran reçoit un fond vidéo : un film Motion Ultra fabriqué par votre machine à partir des images de la série — aucune vidéo facturée, un appel au modèle de texte et 1 à 3 minutes de rendu en plus.',
    'project.ultraFilmStage': 'Motion Ultra — fond vidéo : {step}…',
    'project.ultraFilmCompose': 'composition',
    'project.ultraFilmRender': 'rendu (1 à 3 min)',
    'project.ultraFilmUnavailable': 'Motion Ultra : le rendu vidéo n’est pas disponible en ce moment (module Motion Ultra arrêté ou non activé pour votre compte) ; l’écran garde ses fonds animés.',
    'project.ultraFilmNoSection': 'Motion Ultra : aucune section de cet écran ne se prête à un fond vidéo, il n’a pas été fabriqué.',
    'project.ultraFilmNoSlot': 'Motion Ultra : le fond vidéo a été fabriqué mais la page ne lui a pas réservé de place ; il est attaché à l’écran (carte à côté du cadre).',
    'project.ultraFilmFailed': 'Motion Ultra : le fond vidéo n’a pas pu être fabriqué ({detail}). La section garde son fond animé.',
    'project.legibility': '{count} texte(s) posé(s) sur une image se lisent mal ({list}). « Modifier » peut ajouter un voile ou un fond derrière eux.',
    'project.ultraLegibility': 'Motion Ultra : {count} texte(s) posé(s) sur une image se lisent mal ({list}). « Modifier » peut ajouter un voile ou un fond derrière eux.',
    'project.ultraTooMuchMotion': 'Motion Ultra : cette page anime beaucoup à la fois ({backdrops} fond(s) animé(s) pour {maxBackdrops} conseillés, {loops} animation(s) en boucle pour {maxLoops}). Elle peut ramer sur le canevas ; « Modifier » peut en retirer.',
    'project.ultraStageStoryboard': 'Motion Ultra — storyboard…',
    'project.ultraStageImages': 'Motion Ultra — images {done}/{total}…',
    'project.ultraImagesMissing': 'Motion Ultra : {made} image(s) sur {total} ont pu être générées ({reason}). Les sections concernées utilisent un fond animé à la place.',
    'project.ultraPhotosMissing': 'Motion Ultra : {made} photo(s) libre(s) sur {total} convenaient ({reason}). Les sections concernées utilisent un fond animé à la place.',
    'project.briefStockMissed': 'Photo libre non trouvée — {reason}',
    'project.ultraUnusedImages': 'Motion Ultra : {count} image(s) sur {total} générées pour cet écran n’y apparaissent pas. Elles restent disponibles dans Média.',
    'project.ultraEditLoss': 'Cette modification a retiré {what} de « {name} ». « Revenir à la version précédente », dans le menu de l’écran, le rétablit.',
    'project.ultraLossImages': '{count} image(s) Motion Ultra',
    'project.ultraLossKit': 'le style Motion Ultra',
    'project.ultraLossAnd': ' et ',

    // ---- animations (interrupteur à trois états) ----

    // ---- lire ou non les animations d'UN écran (menu contextuel) ----
    'project.playAnimations': 'Lire les animations',
    'project.playOn': 'Oui',
    'project.playOff': 'Non',
    'project.playOnTitle': 'Cet écran s’anime (par défaut).',
    'project.playOffTitle': 'Cet écran ne bouge pas — utile pour une démo ou une capture.',
    'project.museStageVideo': 'Génération de la vidéo (30 s à 3 min)…',
    'project.museVideoFailed': 'La vidéo n’a pas pu être générée : {detail}. L’écran est produit sans séquence.',
    'project.museStageMotion': 'Muse écrit et réalise le film Motion (2 à 5 min)…',
    'project.museStageCreative': 'Muse écrit et réalise le film Motion Ultra (2 à 5 min)…',
    'project.museMotionFailed': 'Le film n’a pas pu être fait : {detail}. L’écran est produit sans séquence.',
    'project.museStageVideoFind': 'Recherche d’une vidéo libre…',
    'project.museVideoFindFailed': 'Aucune vidéo libre retenue : {detail}. L’écran est produit sans séquence.',
    'project.museVideoNoneFound': 'la recherche n’a rien donné',
    'project.museVideoNoneFits': 'aucune ne correspondait à la page',
    'project.autoVideo.free': 'vidéo libre',
    'project.autoVideo.motion': 'vidéo Motion',
    'project.autoVideo.drawn': 'vidéo Motion Ultra',
    'project.autoVideo.ai': 'vidéo générée par IA',
    'project.aiVideoTitle': 'Une vidéo générée par IA ?',
    'project.aiVideoBody': 'Pour cet écran, Auto suggère une vidéo créée sur mesure par l’IA, jouée au défilement en haut de la page. Voulez-vous la générer ?',
    'project.aiVideoCost': 'Elle est payante (un coût par clip) et ajoute 30 s à 3 min à la génération. Un film Motion est gratuit, fait par votre machine.',
    'project.aiVideoYes': 'Générer la vidéo',
    'project.aiVideoMotion': 'Plutôt un film Motion',
    'project.aiVideoNo': 'Sans vidéo',
    // Motion : deux étapes parce qu’elles ratent différemment. La composition
    // est un appel modèle qui peut refuser en une phrase ; le rendu est une
    // attente. Une seule ligne pour les deux laisserait l’utilisateur devant
    // « en cours » sans savoir laquelle il regarde.
    // Le type que le dossier a choisi, dit sur le badge : c'est la seule trace
    // visible d'une décision que personne n'a prise à la main.
    'project.motionStageRender': 'Film Motion Ultra — rendu, 1 à 3 min… ne quittez pas la page',
    'project.motionStageRevise': 'Film Motion Ultra — modification… ne quittez pas la page',
    'project.motionRevise': 'Modifier le film Motion Ultra…',
    'project.motionReviseTitle': 'Modifier le film Motion Ultra',
    'project.motionReviseBlurb':
      'Dites ce qui doit changer : le reste du film est gardé tel quel. Le nouveau rendu prend 1 à 3 minutes, puis remplace l’ancien film au même endroit — « Revenir à la version précédente » le remet.',
    'project.motionReviseLabel': 'Ce qui doit changer',
    'project.motionReviseHint':
      'Pour une couleur, dites à quoi elle sert : fond, texte ou accent. Ctrl + Entrée pour envoyer.',
    'project.motionRevisePlaceholder': 'Un fond bleu nuit, un titre plus court, un rythme plus lent…',
    'project.motionReviseSubmit': 'Modifier le film',
    'project.motionReviseUnchanged':
      'Le film est revenu identique, donc rien n’a été refait. Pour une couleur, précisez à quoi elle sert : « fond bleu », « texte blanc », « accent orange ».',
    'project.motionReviseDetached':
      'Le nouveau film est prêt et rattaché à l’écran, mais la page ne contient plus l’ancien film à remplacer : ajoutez-le depuis Médias.',
    'project.motionLeaveConfirm':
      'Un film Motion Ultra est en cours. Le rendu se termine côté serveur et le film sera dans Média, mais il ne sera PAS inséré dans l’écran si vous partez maintenant. Quitter quand même ?',
    'project.motionFailed':
      'Le film Motion Ultra n’a pas pu être produit : {detail}. L’écran est produit sans film.',
    'project.museNoImage': 'le dossier n’a proposé aucune image',
    'project.briefImageFailed': 'Image non générée — {reason}',
    'project.briefBackend': 'Backend Mocky requis',
    'project.briefPinned_one': '1 image épinglée',
    'project.briefPinned_other': '{count} images épinglées',
    'project.briefDefault': 'Inspiration, direction artistique et copie réelle',

    // ---- element editor (Modify) ----
    'project.element': 'Élément',
    'project.elementWord': 'élément',
    'project.selectedWord': 'Sélection',
    'project.text': 'Texte',
    'project.textUpdate': 'Mettre à jour',
    'project.recolor': 'Recolorer',
    'project.fromYourDesign': 'Depuis votre design',
    'project.basics': 'Couleurs de base',
    'project.recolorTo': 'Recolorer en {name}',
    'project.recolorToHex': 'Recolorer en {name} ({hex})',
    'project.customHex': 'Couleur hexadécimale personnalisée',
    'project.applyHex': 'Appliquer cette couleur',
    'project.go': 'OK',
    'project.orDescribe': 'Ou décrivez le changement',
    'project.modifyPlaceholder':
      'ex. « agrandis-le et mets-le en gras », « ajoute une ombre », « arrondis les coins »…',
    'project.applyChange': 'Appliquer',
    'project.modifyNote':
      'Maj ou Ctrl + clic pour sélectionner plusieurs éléments · les changements de texte s’appliquent aussitôt quand ils sont uniques · les autres passent par le modèle · tout est réversible depuis le menu de l’écran',

    // ---- recolor swatches ----
    'project.colorInk': 'Encre',
    'project.colorWhite': 'Blanc',
    'project.colorRed': 'Rouge',
    'project.colorAmber': 'Ambre',
    'project.colorGreen': 'Vert',
    'project.colorBlue': 'Bleu',
    'project.colorIndigo': 'Indigo',
    'project.colorFuchsia': 'Fuchsia',

    // ---- screen context menu ----
    'project.regenerate': 'Régénérer une variante',
    // The menu's groups (ProjectView): what changes the screen first, then what
    // leaves with it, then housekeeping.
    'project.menuEditMessage': 'Modifier par message',
    'project.menuAnimations': 'Animations',
    'project.menuExport': 'Exporter',
    'project.menuDesign': 'DESIGN.md',
    'project.copyOf': '{name} (copie)',
    'project.screenNamePrompt': 'Nom de l’écran',
    'project.showCode': 'Voir le code',
    'project.pinReference': 'Épingler comme référence de mise en page',
    'project.unpinReference': 'Ne plus utiliser comme référence',
    'project.editDesign': 'Modifier DESIGN.md',
    // « Médias » et pas « images » : l'entrée de menu et le titre de la modale
    // doivent porter le même nom, et le mot d'ensemble de la médiathèque est
    // « média ». La clé reste `changeImages`, comme `video.*` reste `video` —
    // renommer une clé ne change rien à ce qui se lit.
    'project.changeImages': 'Changer les médias…',
    'project.deriveDesign': 'Faire de cet écran mon DESIGN.md',
    'project.refreshDesign': 'Mettre à jour le dossier depuis cet écran',
    'project.designAlreadyFresh': 'Le dossier est déjà à jour avec « {name} ».',
    'project.designRefreshed': 'Dossier mis à jour depuis « {name} ». Les prochains écrans le suivront.',
    'project.removeElement': 'Supprimer',
    'project.removeNote': 'Élément supprimé',
    'project.removeFailed': 'Suppression impossible : l’écran a changé entre-temps ou le résultat ne serait plus valide.',
    'project.removeRoot': 'C’est l’écran entier : supprimez-le depuis son menu.',
    'project.removeUnknown': 'Mocky ne sait pas retirer cet élément directement. Décrivez le retrait au modèle dans la fenêtre de l’élément.',
    'project.removeSome': 'Sélection supprimée, sauf {n} élément(s) que Mocky ne sait pas retirer directement.',
    'project.removeRepeatedTitle': 'Cet élément se répète',
    'project.removeRepeatedCount': 'Il est dessiné {n} fois par le même code.',
    'project.removeRepeatedUnknown': 'Il est dessiné plusieurs fois par le même code.',
    'project.removeRepeatedConfirm': '{n} élément(s) de la sélection se répètent : ils disparaîtront partout. Continuer ?',
    'project.removeEverywhere': 'Retirer partout',
    'project.removeThisOne': 'Retirer celui-ci',
    'project.selectionCount': '{n} sélectionné(s)',
    'project.selectionModify': 'Modifier ensemble',
    'project.selectionMoveHint': 'Glissez pour déplacer · Alt+flèches',
    'project.moveNote': 'Élément déplacé',
    'project.moveFailed': 'Déplacement impossible : l’écran a changé entre-temps ou le résultat ne serait plus valide.',
    'project.moveRoot': 'C’est l’écran entier : il n’a nulle part où aller.',
    'project.moveUnknown': 'Mocky ne sait pas déplacer cet élément directement. Décrivez le déplacement au modèle dans la fenêtre de l’élément.',
    'project.moveComputed': 'Cette liste est calculée par le code : il n’y a pas d’entrée écrite à déplacer. Demandez-le au modèle.',
    'project.moveRepeated': 'Ce code dessine l’élément plusieurs fois : le déplacer ici le déplacerait partout. Demandez-le au modèle.',
    'project.moveContainer': 'Un élément se déplace parmi ses voisins, pas dans un autre bloc. Demandez-le au modèle pour le sortir de son bloc.',
    'project.moveClassName': 'Ses classes sont calculées par le code : Mocky ne peut pas y écrire sa case dans la grille.',
    'project.moveComponent': 'C’est un composant réutilisé : sa place dans la grille ne peut pas s’écrire sur lui seul.',
    'project.applyDesignConfirm':
      'Faire du DESIGN.md enregistré avec « {name} » la direction de ce projet ? Les écrans suivants la suivront ; la direction actuelle reste accessible depuis les écrans qui l’ont utilisée.',
    'project.deriveDesignBusy': 'Lecture de l’écran…',
    'project.deriveDesignConfirm':
      'Faire du design de « {name} » la direction de ce projet ? Les écrans suivants la suivront ; la direction actuelle reste accessible depuis les écrans qui l’ont utilisée.',
    'project.deriveDesignEmpty': 'Cet écran n’a pas encore de code à analyser.',
    'project.deriveDesignEmptyResult': 'Le modèle n’a rien renvoyé. Réessayez, ou prenez un écran plus abouti.',
    'project.displayFormat': 'Format d’affichage',
    'project.formatMobile': 'Mobile',
    'project.formatTablet': 'Tablette',
    'project.formatDesktop': 'Bureau',
    'project.formatFull': 'Complet',
    'project.formatFullTitle': 'Hauteur complète (ajustée au contenu)',
    'project.formatOf': 'Format {name}',
    'project.addAnimations': 'Ajouter des animations',
    'project.animSubtle': 'Subtiles',
    'project.animModerate': 'Modérées',
    'project.animRich': 'Riches',
    'project.animTitle': 'Ajouter des animations {level} (contenu et mise en page conservés ; réversible)',
    'project.deleteScreenConfirm': 'Supprimer cet écran ?',

    // ---- code viewer ----
    'project.codeKicker': 'Code',
    'project.closeCode': 'Fermer le lecteur de code',

    // ---- in-flight labels ----
    'project.addingMotion': 'Ajout des animations…',
    'project.updating': 'Mise à jour…',

    // ---- errors ----
    'project.noModel': 'Aucun modèle configuré. Ouvrez les Réglages et choisissez un modèle.',
    'project.captureFailed': 'La capture a échoué — réessayez, ou sélectionnez une zone plus petite.',
    'project.exportEmpty': 'Ajoutez au moins un écran avant d’exporter.',
    'project.truncated':
      'Le modèle a atteint sa limite de tokens : l’écran est incomplet. Demandez un écran plus simple (moins de sections), ou utilisez un modèle avec une sortie plus longue.',
    'project.slop': 'Texte générique détecté ({list}). Régénérez pour un rendu propre.',
    // ---- passe qualité ----
    'project.polish': 'Peaufiner (détecter et corriger)',
    'project.polishing': 'Analyse de l’écran, parcouru de haut en bas…',
    'project.polishSeen': 'L’écran a été regardé en entier ({n} captures, défilement et vidéos compris).',
    'project.polishSeenStill': 'L’écran a été regardé en entier ({n} captures), mais à l’arrêt : les vidéos et les effets au défilement n’ont pas été vérifiés.',
    'project.polishNotSeen.no-vision': 'Le rendu n’a pas été regardé : le modèle choisi ne lit pas les images.',
    'project.polishNotSeen.no-picture': 'Le rendu n’a pas été regardé : la capture de l’écran a échoué.',
    'project.polishNotSeen.no-answer': 'Le rendu n’a pas été regardé : le modèle n’a pas répondu.',
    'project.visual-blank': 'Zone vide ou média qui ne s’affiche pas',
    'project.visual-overlap': 'Éléments qui se recouvrent',
    'project.visual-cut': 'Contenu coupé',
    'project.visual-illegible': 'Texte illisible',
    'project.visual-layout': 'Mise en page cassée',
    'project.visual-picture': 'Image mal cadrée ou hors sujet',
    'project.visual-scroll': 'Défaut au défilement',
    'project.visual-broken': 'Défaut visible',
    'project.polishingPass': 'Correction {i} — {n} point(s) à reprendre',
    'project.polishClean': 'Rien à reprendre — {score}/20.',
    'project.polishFixed': 'Écran peaufiné — {score}/20. Corrigé : {list}.',
    'project.polishResidual':
      'Reste à reprendre ({score}/20) : {list}. Relancez « Peaufiner » ou modifiez la direction.',
    'project.polishFailed':
      'La passe qualité n’a pas abouti. L’écran est intact — réessayez, ou vérifiez le modèle dans les réglages.',

    // ---- starter examples ----
    'project.example1': 'Une page de tarifs SaaS avec trois formules et une bascule mensuel/annuel',
    'project.example2': 'Un écran de connexion mobile avec e-mail, mot de passe et connexion via un réseau social',
    'project.example3':
      'Un tableau de bord analytique avec des cartes de chiffres, un graphique et une liste d’activité',
  } as Record<string, string>,
  en: {
    // ---- documents ----
    'project.docDownload': 'Download…',
    'project.docOverflow':
      'In “{name}”, the content runs past the edge of page {pages}: it would be cut off in print. Right-click the document › “Fit to page”, or ask for one more page.',
    'project.docOverflowMany':
      'In “{name}”, the content runs past the edge of pages {pages}: it would be cut off in print. Right-click the document › “Fit to page”, or ask for one more page.',
    'project.docFit': 'Fit to page',
    'project.docFitting': 'Fitting to the page…',
    'project.docFitMeasuring': 'Measuring the overflow…',
    'project.docFitDone': '“{name}” now fits its page.',
    'project.docFitCloser':
      '“{name}” still runs {px} px past the edge (page {pages}). Run “Fit to page” again from the right-click menu, or shorten the text.',
    'project.docFitRejected':
      'The fit did not make “{name}” fit its page: the document was left as it was. Shorten the text or ask for one more page.',
    'project.docFitNothing': 'Nothing runs past the edge of “{name}”: there was nothing to fit.',
    'project.docFitFailed': 'Fitting “{name}” failed: the document was left as it was.',
    'project.docUltraSkipped':
      'Motion Ultra does not apply to documents: a printed page does not move. The document is generated without it.',
    'project.docPictureMissing':
      'No picture could be found for this document ({reason}): a composition of shapes stands in.',
    'project.exportDocsOnly': 'This project only holds documents: download them one by one, with their “Download” button.',
    'project.exportDocsSkipped': 'Documents are not part of the React project: use their “Download” button.',
    // ---- toolbar ----
    'project.back': 'Back',
    'project.linkTitle': 'Draw links between screens',
    'project.modifyTitle': 'Click an element in a screen, then describe a change — no code needed',
    'project.interactTitle': 'Make all screens interactive (clickable buttons, animations)',
    'project.annotateTitle': 'Snip a region of a screen into the chat as a numbered reference',
    'project.frameTitle': 'Show or hide the iPhone frame on mobile screens',
    'project.frameNeedsMobile': 'No mobile screen in this project — the iPhone frame has nothing to wrap',
    'project.systemTitle': 'Live design system — your DESIGN.md tokens, and a way to recolor them',
    'project.demoTitle': 'Play the prototype — follows the links you placed',
    'project.moreTools': 'More',
    'project.moreToolsTitle': 'The rest of the canvas tools — interact, annotate, frame, system, demo, export',
    'project.autoLink': 'Suggest links',
    'project.autoLinkFrom': 'From which screen',
    'project.autoLinkWorking': 'Reading the screen…',
    'project.autoLinkNeedsScreens': 'It takes at least two screens to link anything.',
    'project.autoLinkTitle': 'Suggested links',
    'project.autoLinkBlurb': 'Untick anything that looks wrong. Nothing is written until you confirm.',
    'project.autoLinkApply': 'Create the {count} links',
    'project.autoLinkApplyOne': 'Create the link',
    'project.autoLinkNone': 'Nothing obvious to suggest on this screen.',
    'project.autoLinkNoneWhy': 'Nothing here points clearly at another screen — no link written by the model, no label echoing another screen’s words. Link mode is still there to place them by hand.',
    'project.autoLinkUnnamed': 'unlabelled element',
    'project.autoLinkWhyHref': 'the link written in the screen points at this page',
    'project.autoLinkWhyPrompt': 'the label echoes the target screen’s words',
    'project.autoLinkWhyContent': 'the label appears in the target screen’s content',
    'project.demoFlow': 'Walk through',
    'project.demoFlowTitle': 'Step through the screens in order, with nothing to wire up',
    'project.webExportPng': 'Export as a PNG image (whole page)',
    'project.webExportPptx': 'Export as PowerPoint',
    'project.webExporting': 'Exporting “{name}”…',
    'project.webExportingSlide': 'Slide {n} of {total}…',
    'project.webExportedPng': 'Image downloaded: {file}.',
    'project.webExportedPptx': 'PowerPoint downloaded: {file} ({count} slides, editable text).',
    'project.webExportFailed': 'The export failed: {error}',
    'project.exportTitle': 'Export a runnable Vite + React + Tailwind project',

    // ---- export menu ----
    'project.exportHeading': 'Runnable project (.zip)',
    'project.exportShadcn': 'shadcn-ready',
    'project.exportShadcnHint': 'Theme tokens from DESIGN.md; “npx shadcn add” works',
    'project.exportPlain': 'Plain Tailwind',
    'project.exportPlainHint': 'Tailwind + vendored UI components',
    'project.exportDaisy': 'daisyUI',
    'project.exportDaisyHint': 'Tailwind + the daisyUI plugin',

    // ---- links panel ----
    'project.links': 'Links',
    'project.done': 'Done',
    'project.closeLinkMode': 'Leave link mode',
    'project.noLinks': 'No links yet. Click a button inside a screen to create one.',
    'project.centerOnLink': 'Center the canvas on this link',
    'project.missingTarget': '(missing screen)',
    'project.onScreen': 'on {name}',
    'project.deleteLink': 'Delete link',
    'project.deleteLinkOn': 'Delete link on {name}',

    // ---- link target picker ----
    'project.linkKicker': 'Link',
    'project.linkElement': '“{label}”',
    'project.thisElement': 'This element',
    'project.linkQuestion': 'which screen?',
    'project.linkHelp': 'In demo mode, clicking this element opens the chosen screen.',
    'project.linkNoOther': 'Add another screen first to link to it.',

    // ---- composer ----
    'project.format': 'Format',
    'project.designChip': 'Design',
    'project.designTitle': 'Manage DESIGN.md',
    'project.redesignChip': 'New direction',
    'project.redesignTitle':
      'Every screen in this project follows the same design direction. Tick this and the prompt below writes a new one, which the screens after it will follow.',
    'project.redesignOnTitle':
      'This prompt will redefine the project’s direction. The box unticks itself once the screen is generated.',
    'project.museToggle': 'Muse — inspiration, art direction & real copy',
    'project.museHint':
      'Try Muse: it finds references, writes an art direction, and replaces lorem ipsum with real copy. Click to turn it on.',
    // ---- composer: screenshots of an existing site ----
    'project.siteAttach': 'Attach an existing site or document',
    'project.siteAttachShort': 'Site or document',
    'project.siteAttachTitle':
      'Attach what you want to reproduce or redesign: screenshots of a site (or its .html page, or a .zip of the site), or a PowerPoint (.pptx), Word (.docx) or PDF document. You can also paste them into the field or drop them on the bar.',
    'project.sitePlaceholder': 'Add details if needed (which page, what matters)… or just generate',
    'project.siteModeLabel': 'What to do with this site',
    'project.siteReproduce': 'Reproduce',
    'project.siteRedesign': 'Redesign',
    'project.siteReproduceHint':
      'Same layout, same copy, same colours. Muse and the project’s direction do not apply.',
    'project.siteRedesignHint':
      'Same content, new design: the project’s direction, or Muse’s when it is on.',
    'project.siteEditHint': 'Screenshots attached as references: say what to take from them.',
    'project.siteShotN': 'Screenshot {n}',
    'project.siteShotParts': 'Long page, cut into {count} parts to stay legible',
    'project.siteRemove': 'Remove this screenshot',
    'project.siteRemoveN': 'Remove screenshot {n}',
    'project.siteReading': 'Reading the screenshot…',
    'project.siteDefaultReproduce': 'Reproduce this site',
    'project.siteDefaultRedesign': 'Redesign this site',
    'project.siteNotImage':
      'Accepted: PNG, JPEG, WebP or GIF images, an .html page or a .zip of the site, or a .pptx, .docx or .pdf document. Save an old .ppt or .doc in the current format first.',
    'project.docAlone': 'A document is attached on its own: remove what is already attached to attach another.',
    'project.docUnreadable': 'This document could not be read: check that it opens, or attach a screenshot of it.',
    'project.docPassword': 'This PDF is password-protected: save a copy without a password.',
    'project.docTooBig': 'This PDF is over 25 MB.',
    'project.docEmpty': 'This document has no page to show.',
    'project.docShotPages': '{kind} document — {count} page(s)',
    'project.docApprox':
      'This {kind} holds {count} element(s) Mocky cannot redraw as they are (a chart, a SmartArt, a special shape): they will come out as blocks. For a faithful copy, export it as a PDF from PowerPoint or Word and attach the PDF instead.',
    'project.docDefaultReproduce': 'Reproduce this document',
    'project.docDefaultRedesign': 'Redesign this document',
    'project.siteTooLarge': 'This file is over 30 MB — probably neither a screenshot nor a site.',
    'project.siteFull': 'That is enough screenshots for one request: 4 at most, and 8 page parts in all.',
    'project.siteUnreadable': 'This image could not be read.',
    // ---- Muse: a picture linked in the Inspiration field ----
    'project.museLinkNoVision':
      'The text model cannot see pictures: of the inspiration picture, Muse kept only the colours.',
    'project.museLinkTooLarge': 'The inspiration picture is over 15 MB: Muse did not use it.',
    'project.briefVideoBlocked':
      'The video {url} cannot play in the preview (only Mocky’s own videos can): import it into the media library to embed it.',
    'project.briefScriptBlocked':
      'The library {url} cannot load in the preview: the screen was built with Mocky’s components instead.',
    'project.briefImagesUnused':
      '{count} of the {total} picture(s) the brief imposes do not appear on the screen: {list}. Ask for an edit that uses them.',
    'project.briefMediaHint':
      '{count} picture(s) imposed by the brief: they will be used as they are, with no picture generated by Muse or Motion Ultra. If the page leaves one out, one correction pass at most will follow (one more model call).',
    'project.briefMediaBlocked':
      '{count} video(s) or librar(ies) hosted elsewhere cannot load in the preview.',
    'project.briefFixed':
      'A correction pass added what the brief imposed and the first version had left out ({fixed} point(s)).',
    'project.cropProblem':
      '“{screen}”: the crop {crop} cannot be drawn ({problem}). Check its coordinates and the sheet size in the brief.',
    'project.interactEditLoss': 'The edit of “{name}” removed: {what}. “Revert” brings the previous version back.',
    'project.interactLossComponents': 'interactions ({list})',
    'project.interactLossPictures': '{count} picture address(es)',
    'project.interactLossIds': 'anchors ({list})',
    'project.interactUnused':
      'The brief describes gestures or transitions, but the screen uses none of Mocky’s interaction components: they were written by hand or left out.',
    'project.museLinkUnreadable': 'The inspiration picture could not be read: Muse did not use it.',
    'project.museLinkOnlyFirst': 'Several inspiration pictures: Muse draws on the first one only.',
    'project.museLinkDirection':
      'The project’s direction was redone from the inspiration picture: the next screens will follow it.',
    'project.museLinkFallback':
      'Muse could not write the direction: only the inspiration picture’s colours were taken, and the screen follows the picture for the rest.',
    'project.museLinkDossierBlind':
      'Muse’s model cannot see pictures: the direction comes from the colours measured on the inspiration picture, and the screen follows the picture for the rest.',
    'project.siteSourceFailed': 'This page could not be displayed: check that it opens in a browser, or attach a screenshot of it.',
    'project.siteZipNoPage': 'This .zip contains no .html page.',
    'project.siteZipUnsupported':
      'This .zip cannot be read here (encrypted, too large once unpacked, or an unusual format). Zip the site’s folder again as a standard .zip.',
    'project.siteNoVision':
      'The active model does not read images, so it could not see the screenshots. Pick a vision model in Settings.',
    'project.siteUltraSkipped':
      'Motion Ultra is not applied to a screen built from a site: its storyboard would invent sections the site already has.',
    'project.siteMuseSkipped':
      'The site’s content could not be read, so Muse did not run rather than invent another product. The redesign follows the project’s direction.',
    'project.sitePicturesMissing':
      '{missing} of the site’s {total} pictures got no replacement ({reason}): a colour block stands in.',
    'project.siteRegenGone':
      'This screen was built from screenshots that are no longer in memory — they are never saved. Attach them again in the composer to redo it.',
    'project.composerEdit_one': 'Describe a change to apply to the selected screen…',
    'project.composerEdit_other': 'Describe a change to apply to the {count} selected screens…',
    'project.stopTitle': 'Cancel the generation in progress — the model calls are cut, nothing more is spent',
    'project.stopFilmTitle': 'Cancel the film being made — the page stays as it is',
    'project.clearSelection': 'clear',
    'project.removeFromSelection': 'Remove from selection',
    'project.removeFromSelectionOf': 'Remove “{name}” from the selection',

    // ---- annotation references ----
    'project.refAttached': 'Reference [{n}] — attached to the model',
    'project.refAlt': 'reference {n}',
    'project.removeRef': 'Remove reference',
    'project.removeRefN': 'Remove reference {n}',

    // ---- busy & brief ----
    'project.busyMuse': 'Muse…',
    'project.busyAuto': 'Jev is choosing the options…',
    'project.busyDiagram': 'Choosing the diagram…',
    'project.autoChose': 'Auto: Jev switched on {list}.',
    'project.autoChoseNone': 'Auto: Jev switched on no option for this request.',
    'project.autoByText': 'Jev did not answer; the text model chose instead.',
    'project.autoFailed': 'Auto: Jev could not choose the options ({error}). Your manual settings were used.',
    'project.busyPlanning': 'Planning…',
    'project.busySite': 'Reading the site…',
    'project.busySitePictures': 'Site pictures…',
    'project.busyDocPicture': 'Document picture…',
    'project.busyDesign': 'Direction…',
    'project.museStageDossier': 'Gathering inspiration & writing the dossier…',
    'project.museStageReading': 'Reading {site}…',
    'project.museStageDistilling': 'Analysing the sites…',
    'project.museReadOk': 'Inspiration sites read: {list}.',
    'project.museReadSeen': '{site} (by screenshot)',
    'project.museReadFailed': 'Not read: {list}.',
    'project.museStageInspiration': 'Generating the inspiration image…',
    'project.museStageHero': 'Generating the hero image…',
    'project.museStageStock': 'Finding free stock photos…',
    'project.imageSource': 'Images',
    'project.imageSourceAi': 'AI',
    'project.imageSourceAiTitle': 'Muse and Motion Ultra pictures are generated by the configured image model',
    'project.imageSourceStock': 'Free',
    'project.imageSourceStockTitle':
      'Muse and Motion Ultra pictures are real free stock photos (Pexels, Pixabay), found from each picture’s subject — free of charge, nothing is generated',
    'project.imageSourceNone': 'None',
    'project.imageSourceNoneTitle':
      'No new picture: nothing is generated or taken from the free libraries. The pictures this project already uses are still offered to the screen.',
    'project.docImage': 'Picture',
    'project.docImageNone': 'No picture',
    'project.docImageNoneTitle': 'The document is composed of shapes and colour, with no photo — nothing is searched for or generated',
    'project.docImageAi': 'Generated',
    'project.docImageAiTitle': 'One picture is generated for the document by the configured image model (may be paid)',
    'project.docImageStock': 'Free photo',
    'project.docImageStockTitle': 'One real free stock photo (Pexels, Pixabay) is found from the document’s subject — free of charge, nothing is generated',
    'project.museStageMedia': 'Reading your media (palette, mood)…',

    // ---- Motion Ultra (project setting, paused from the composer) ----
    'project.designFollowed': 'The direction follows the change: {changes}. The Design System panel and the next screens use these colours.',
    // ---- a new direction mid-project (lib/redirection.ts) ----
    'project.redirectWriting': 'Writing a new art direction, then restyling the screen…',
    'project.redirectDone': 'New art direction applied to {count} screen(s) and saved for the project: the next screens will follow it. The Design System panel can put the old one back.',
    'project.redirectClose': 'New direction applied to {count} screen(s), but its palette stays close to the old one. Name the colours you want ("black ground, yellow accent") to go further.',
    // ---- token propagation (lib/tokenPropagate.ts) ----
    'project.tokens.offer': '{n} screen(s) still use the old value: {changes}.',
    'project.tokens.color': '{label} {from} → {to}',
    'project.tokens.font': '{label} font {from} → {to}',
    'project.tokens.role.display': 'heading',
    'project.tokens.role.body': 'body',
    'project.tokens.near': '{n} close but different colour(s) will stay as they are: only the exact value is replaced.',
    'project.tokens.apply': 'Apply to the screens',
    'project.tokens.applying': 'Applying…',
    'project.tokens.dismiss': 'Dismiss',
    'project.tokens.applied': '{n} screen(s) updated. “Revert” on a screen goes back to its previous state.',
    'project.tokens.appliedSome': '{n} screen(s) updated, {skipped} left as they were: changed meanwhile, being worked on, or the rewrite did not parse.',
    'project.designFollowedOne': '{label} {from} → {to}',
    'project.autoReverted': '“{name}” stopped rendering after the last change and the automatic repair could not fix it: the screen was put back to its previous version, at no extra cost. “Revert to the previous version” reopens the broken one if you want to work from it.',
    'project.ultraChip': 'Motion Ultra',
    'project.ultraPaused': 'paused',
    'project.ultraEnableTitle':
      'Turn Motion Ultra on for this project: every new screen is storyboarded, illustrated with a series of pictures generated together, and set in motion (living backgrounds, glass, display type).',
    'project.ultraActiveTitle':
      'Motion Ultra is on for this project. Click to pause it for the next generations.',
    'project.ultraPausedTitle':
      'Motion Ultra is paused in this composer — the next screens are generated normally. Click to resume it.',
    'project.ultraCountTitle': '{count} pictures generated per screen — about {minutes} more minutes of waiting, and {count} pictures billed by your provider.',
    'project.ultraDisable': 'Turn Motion Ultra off for this project',
    'project.ultraCost': '≈ +{minutes} min',
    'project.ultraVideo': 'Video background',
    'project.ultraVideoCost': '+1–3 min',
    'project.ultraVideoTitle': 'One section of each new screen gets a video background: a Motion Ultra film made by your own machine from the series’ pictures — no video is billed, one text-model call and 1 to 3 minutes of rendering on top.',
    'project.ultraFilmStage': 'Motion Ultra — video background: {step}…',
    'project.ultraFilmCompose': 'composing',
    'project.ultraFilmRender': 'rendering (1 to 3 min)',
    'project.ultraFilmUnavailable': 'Motion Ultra: video rendering is not available right now (Motion Ultra worker stopped, or not enabled for your account); the screen keeps its animated backgrounds.',
    'project.ultraFilmNoSection': 'Motion Ultra: no section of this screen suits a video background, so none was made.',
    'project.ultraFilmNoSlot': 'Motion Ultra: the video background was made but the page kept no place for it; it is attached to the screen (card beside the frame).',
    'project.ultraFilmFailed': 'Motion Ultra: the video background could not be made ({detail}). The section keeps its animated background.',
    'project.legibility': '{count} piece(s) of text laid over a picture are hard to read ({list}). “Edit” can add a veil or a panel behind them.',
    'project.ultraLegibility': 'Motion Ultra: {count} piece(s) of text laid over a picture are hard to read ({list}). “Edit” can add a veil or a panel behind them.',
    'project.ultraTooMuchMotion': 'Motion Ultra: this page moves a lot at once ({backdrops} animated background(s) for {maxBackdrops} advised, {loops} looping animation(s) for {maxLoops}). It may stutter on the canvas; “Edit” can take some out.',
    'project.ultraStageStoryboard': 'Motion Ultra — storyboard…',
    'project.ultraStageImages': 'Motion Ultra — pictures {done}/{total}…',
    'project.ultraImagesMissing': 'Motion Ultra: {made} of {total} pictures could be generated ({reason}). The sections that wanted them use an animated background instead.',
    'project.ultraPhotosMissing': 'Motion Ultra: {made} of {total} free photos suited ({reason}). The sections that wanted them use an animated background instead.',
    'project.briefStockMissed': 'No free photo found — {reason}',
    'project.ultraUnusedImages': 'Motion Ultra: {count} of the {total} pictures generated for this screen do not appear in it. They are still in Media.',
    'project.ultraEditLoss': 'This change removed {what} from “{name}”. “Revert to the previous version”, in the screen’s menu, brings it back.',
    'project.ultraLossImages': '{count} Motion Ultra picture(s)',
    'project.ultraLossKit': 'the Motion Ultra style',
    'project.ultraLossAnd': ' and ',

    // ---- animations (three-state override) ----

    // ---- play ONE screen's animations, or not (context menu) ----
    'project.playAnimations': 'Play animations',
    'project.playOn': 'Yes',
    'project.playOff': 'No',
    'project.playOnTitle': 'This screen animates (the default).',
    'project.playOffTitle': 'This screen holds still — useful for a demo or a recording.',
    'project.museStageVideo': 'Generating the video (30 s to 3 min)…',
    'project.museVideoFailed': 'The video could not be generated: {detail}. The screen is produced without a sequence.',
    'project.museStageMotion': 'Muse is writing and directing the Motion film (2 to 5 min)…',
    'project.museStageCreative': 'Muse is writing and directing the Motion Ultra film (2 to 5 min)…',
    'project.museMotionFailed': 'The film could not be made: {detail}. The screen is produced without a sequence.',
    'project.museStageVideoFind': 'Looking for a free video…',
    'project.museVideoFindFailed': 'No free video kept: {detail}. The screen is produced without a sequence.',
    'project.museVideoNoneFound': 'the search found nothing',
    'project.museVideoNoneFits': 'none of them suited the page',
    'project.autoVideo.free': 'free video',
    'project.autoVideo.motion': 'Motion video',
    'project.autoVideo.drawn': 'Motion Ultra video',
    'project.autoVideo.ai': 'AI-generated video',
    'project.aiVideoTitle': 'An AI-generated video?',
    'project.aiVideoBody': 'For this screen, Auto suggests a video made to measure by AI, played as the visitor scrolls at the top of the page. Do you want to generate it?',
    'project.aiVideoCost': 'It is paid (a cost per clip) and adds 30 s to 3 min to the generation. A Motion film is free, made by your own machine.',
    'project.aiVideoYes': 'Generate the video',
    'project.aiVideoMotion': 'A Motion film instead',
    'project.aiVideoNo': 'No video',
    // The kind the dossier chose, said on the badge: the only visible trace of a
    // decision nobody made by hand.
    'project.motionStageRender': 'Motion Ultra film — rendering, 1 to 3 min… do not leave the page',
    'project.motionStageRevise': 'Motion Ultra film — revising… do not leave the page',
    'project.motionRevise': 'Revise the Motion Ultra film…',
    'project.motionReviseTitle': 'Revise the Motion Ultra film',
    'project.motionReviseBlurb':
      'Say what should change: the rest of the film is kept as it is. The new render takes 1 to 3 minutes, then replaces the old film in the same place — “Revert to previous version” brings it back.',
    'project.motionReviseLabel': 'What should change',
    'project.motionReviseHint': 'For a colour, say what it is for: background, text or accent. Ctrl + Enter to send.',
    'project.motionRevisePlaceholder': 'A dark blue background, a shorter title, a slower pace…',
    'project.motionReviseSubmit': 'Revise the film',
    'project.motionReviseUnchanged':
      'The film came back identical, so nothing was rendered again. For a colour, say what it is for: “blue background”, “white text”, “orange accent”.',
    'project.motionReviseDetached':
      'The new film is ready and attached to the screen, but the page no longer contains the old film to replace: add it from Media.',
    'project.motionLeaveConfirm':
      'A Motion Ultra film is in progress. The render finishes on the server and the film will be in Media, but it will NOT be placed in the screen if you leave now. Leave anyway?',
    'project.motionFailed':
      'The Motion Ultra film could not be produced: {detail}. The screen is produced without a film.',
    'project.museNoImage': 'the dossier proposed no image',
    'project.briefImageFailed': 'No image generated — {reason}',
    'project.briefBackend': 'Mocky backend required',
    'project.briefPinned_one': '1 pinned image',
    'project.briefPinned_other': '{count} pinned images',
    'project.briefDefault': 'Inspiration, art direction and real copy',

    // ---- element editor (Modify) ----
    'project.element': 'Element',
    'project.elementWord': 'element',
    'project.selectedWord': 'Selected',
    'project.text': 'Text',
    'project.textUpdate': 'Update',
    'project.recolor': 'Recolor',
    'project.fromYourDesign': 'From your design',
    'project.basics': 'Basic colors',
    'project.recolorTo': 'Recolor to {name}',
    'project.recolorToHex': 'Recolor to {name} ({hex})',
    'project.customHex': 'Custom hex color',
    'project.applyHex': 'Apply this color',
    'project.go': 'Go',
    'project.orDescribe': 'Or describe any change',
    'project.modifyPlaceholder': 'e.g. “make it bigger and bold”, “add a shadow”, “round the corners”…',
    'project.applyChange': 'Apply change',
    'project.modifyNote':
      'Shift or Ctrl + click to select several elements · text changes apply instantly when they are unique · other changes go through the model · everything is revertable from the screen menu',

    // ---- recolor swatches ----
    'project.colorInk': 'Ink',
    'project.colorWhite': 'White',
    'project.colorRed': 'Red',
    'project.colorAmber': 'Amber',
    'project.colorGreen': 'Green',
    'project.colorBlue': 'Blue',
    'project.colorIndigo': 'Indigo',
    'project.colorFuchsia': 'Fuchsia',

    // ---- screen context menu ----
    'project.regenerate': 'Regenerate a variant',
    // The menu's groups (ProjectView): what changes the screen first, then what
    // leaves with it, then housekeeping.
    'project.menuEditMessage': 'Edit with a message',
    'project.menuAnimations': 'Animations',
    'project.menuExport': 'Export',
    'project.menuDesign': 'DESIGN.md',
    'project.copyOf': '{name} (copy)',
    'project.screenNamePrompt': 'Screen name',
    'project.showCode': 'Show code',
    'project.pinReference': 'Pin as layout reference',
    'project.unpinReference': 'Unpin as reference',
    'project.editDesign': 'Edit DESIGN.md',
    // “Media”, not “images”: the menu entry and the dialog's own title have to
    // read the same, and the library's collective word is media. The key stays
    // `changeImages`, the way `video.*` stays `video` — renaming a key changes
    // nothing anybody reads.
    'project.changeImages': 'Change the media…',
    'project.deriveDesign': 'Make this screen my DESIGN.md',
    'project.refreshDesign': 'Update the dossier from this screen',
    'project.designAlreadyFresh': 'The dossier is already up to date with “{name}”.',
    'project.designRefreshed': 'Dossier updated from “{name}”. The next screens will follow it.',
    'project.removeElement': 'Delete',
    'project.removeNote': 'Element deleted',
    'project.removeFailed': 'Could not delete: the screen changed in the meantime or the result would no longer be valid.',
    'project.removeRoot': 'That is the whole screen: delete it from its menu.',
    'project.removeUnknown': 'Mocky cannot remove this element directly. Ask the model for it in the element’s window.',
    'project.removeSome': 'Selection deleted, except {n} element(s) Mocky cannot remove directly.',
    'project.removeRepeatedTitle': 'This element repeats',
    'project.removeRepeatedCount': 'The same code draws it {n} times.',
    'project.removeRepeatedUnknown': 'The same code draws it several times.',
    'project.removeRepeatedConfirm': '{n} element(s) in the selection repeat: they will disappear everywhere. Continue?',
    'project.removeEverywhere': 'Remove everywhere',
    'project.removeThisOne': 'Remove this one',
    'project.selectionCount': '{n} selected',
    'project.selectionModify': 'Change together',
    'project.selectionMoveHint': 'Drag to move · Alt+arrows',
    'project.moveNote': 'Element moved',
    'project.moveFailed': 'Could not move: the screen changed in the meantime or the result would no longer be valid.',
    'project.moveRoot': 'That is the whole screen: it has nowhere to go.',
    'project.moveUnknown': 'Mocky cannot move this element directly. Ask the model for it in the element’s window.',
    'project.moveComputed': 'The code computes this list: there is no written entry to move. Ask the model for it.',
    'project.moveRepeated': 'The same code draws this element several times: moving it here would move it everywhere. Ask the model for it.',
    'project.moveContainer': 'An element moves among its neighbours, not into another block. Ask the model to take it out of its block.',
    'project.moveClassName': 'Its classes are computed by the code: Mocky cannot write its grid cell into them.',
    'project.moveComponent': 'It is a reused component: its place in the grid cannot be written on this one alone.',
    'project.applyDesignConfirm':
      'Make the DESIGN.md recorded with “{name}” this project’s direction? Later screens will follow it; the current direction stays reachable from the screens that used it.',
    'project.deriveDesignBusy': 'Reading the screen…',
    'project.deriveDesignConfirm':
      'Make the design of “{name}” this project’s direction? Later screens will follow it; the current direction stays reachable from the screens that used it.',
    'project.deriveDesignEmpty': 'This screen has no code to read yet.',
    'project.deriveDesignEmptyResult': 'The model returned nothing. Try again, or pick a more finished screen.',
    'project.displayFormat': 'Display format',
    'project.formatMobile': 'Mobile',
    'project.formatTablet': 'Tablet',
    'project.formatDesktop': 'Desktop',
    'project.formatFull': 'Full',
    'project.formatFullTitle': 'Full height (fit content)',
    'project.formatOf': '{name} format',
    'project.addAnimations': 'Add animations',
    'project.animSubtle': 'Subtle',
    'project.animModerate': 'Moderate',
    'project.animRich': 'Rich',
    'project.animTitle': 'Add {level} motion (keeps content & layout; revertable)',
    'project.deleteScreenConfirm': 'Delete this screen?',

    // ---- code viewer ----
    'project.codeKicker': 'Code',
    'project.closeCode': 'Close the code viewer',

    // ---- in-flight labels ----
    'project.addingMotion': 'Adding motion…',
    'project.updating': 'Updating…',

    // ---- errors ----
    'project.noModel': 'No model set. Open Settings and pick a model first.',
    'project.captureFailed': 'Screenshot failed — try again, or select a smaller area.',
    'project.exportEmpty': 'Add at least one screen before exporting.',
    'project.truncated':
      'The model hit its token limit: the screen is incomplete. Ask for a simpler screen (fewer sections), or use a model with a longer output.',
    'project.slop': 'Generic placeholder text detected ({list}). Regenerate for a clean result.',
    // ---- quality pass ----
    'project.polish': 'Polish (detect and correct)',
    'project.polishing': 'Checking the screen from top to bottom…',
    'project.polishSeen': 'The whole screen was looked at ({n} captures, scrolling and videos included).',
    'project.polishSeenStill': 'The whole screen was looked at ({n} captures), but at rest: videos and scroll effects were not checked.',
    'project.polishNotSeen.no-vision': 'The rendering was not looked at: the chosen model cannot read images.',
    'project.polishNotSeen.no-picture': 'The rendering was not looked at: the screen could not be captured.',
    'project.polishNotSeen.no-answer': 'The rendering was not looked at: the model did not answer.',
    'project.visual-blank': 'Empty area or media not showing',
    'project.visual-overlap': 'Elements covering each other',
    'project.visual-cut': 'Cut-off content',
    'project.visual-illegible': 'Unreadable text',
    'project.visual-layout': 'Broken layout',
    'project.visual-picture': 'Picture badly cropped or off-topic',
    'project.visual-scroll': 'Defect while scrolling',
    'project.visual-broken': 'Visible defect',
    'project.polishingPass': 'Correction {i} — {n} issue(s) to address',
    'project.polishClean': 'Nothing to address — {score}/20.',
    'project.polishFixed': 'Screen polished — {score}/20. Fixed: {list}.',
    'project.polishResidual':
      'Still open ({score}/20): {list}. Run Polish again, or adjust the direction.',
    'project.polishFailed':
      'The quality pass did not complete. The screen is untouched — try again, or check the model in settings.',

    // ---- starter examples ----
    'project.example1': 'A SaaS pricing page with three tiers and a monthly/yearly toggle',
    'project.example2': 'A mobile login screen with email, password and social sign-in',
    'project.example3': 'An analytics dashboard with stat cards, a chart and an activity list',
  } as Record<string, string>,
}
