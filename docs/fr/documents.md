---
description: Flyers, rapports, CV et posts pour les réseaux — des pages fixes que l’on télécharge en PDF, en présentation ou en images.
badge: Nouveau
source_hash: d65955b16d70
---

# Documents et posts pour les réseaux sociaux

L’essentiel de ce que fabrique Mocky est un **écran** : une page d’application
ou de site, mise en page pour une fenêtre et faite pour être cliquée. Un
**document** est l’autre sorte de chose qu’il sait faire — un flyer, un rapport,
un CV, un carrousel Instagram — et ce n’est pas un écran à une autre largeur.
C’est une pile de pages de **taille fixe**, composées une par une comme une
feuille dans un logiciel de mise en page, et il sort de Mocky sous forme de
fichier : un PDF, une présentation PowerPoint, des images, ou un PSD ou un SVG en calques.

Cette page décrit ce qui change quand ce que vous fabriquez est un document, et
les trois choses qu’on ne peut faire qu’avec lui : le télécharger, l’ajuster à
sa page, et le voir tenu en main ou publié dans un fil.

:::why
Un document construit comme une page web échoue d’une manière que personne ne
voit avant l’impression : un « flyer » mis en page sur 1 440 px de large est une
page d’accueil avec le mot flyer dans son titre, et un rapport qui défile n’a
aucun saut de page à mettre dans un PDF. Fixer d’abord la taille de la page est
ce qui met trois choses d’accord — ce que montre le canevas, ce que contient le
fichier, et l’endroit où un champ à remplir y tombe.
:::

---

## En faire un

:::steps id=make-document
1. **Choisissez un type.** Dans le composeur, ouvrez `Type d’écran` et prenez-en
   un dans `Documents à imprimer ou exporter` ou dans `Réseaux sociaux`.
2. **Vérifiez le format.** Les puces `Mobile` / `Ordinateur` / `Tablette` sont
   remplacées par des formats de page, celui du type étant sélectionné. Prenez-en
   un autre si besoin.
3. **Choisissez l’image.** Un document propose `Image` : `Sans image` (formes et
   couleurs seulement), `Générée` (une image par le modèle d’image) ou `Photo
   libre` (une vraie photo Pexels ou Pixabay, quand l’instance a une clé).
4. **Décrivez-le et générez.** Un champ vide reçoit un exemple pour le type ; vos
   propres mots ne sont jamais remplacés.
:::

:::hotspots src=../assets/ui/fr/types.webp alt="Le menu Type d’écran : documents, réseaux sociaux et écrans"
- 50,1.4 **Ce que fait un type**: Il donne au modèle la structure de ce genre d’écran. Vos mots passent d’abord, et le style reste celui de votre direction.
- 50,7.3 **Documents à imprimer ou exporter**: Flyer, affiche, rapport, documentation, CV, facture ou devis, certificat, menu, carte de visite — des pages fixes. Voir [Documents](documents.md).
- 50,43.9 **Réseaux sociaux**: Des posts Instagram, Facebook et LinkedIn, aux tailles des plateformes.
- 50,57.6 **Écrans**: Tableau de bord, planning, kanban, tableau, page d’accueil, tarifs, produit, paiement, connexion, onboarding, paramètres, messagerie, réservation, article, portfolio.
:::

Le type reste armé après la génération, et un projet s’ouvre sur le type et le
format de son dernier écran : la demande suivante dans un projet de flyers est
aussi un flyer, pas une page web. La croix à côté de la puce (`Retirer le type
d’écran`) ramène aux écrans, et ce choix est retenu de la même façon.

Un document saute ce qui n’a de sens que pour un écran : le planificateur, Motion
Ultra, la vidéo au défilement et toute animation — une page s’imprime au repos.
Muse et la direction du projet s’appliquent toujours, pour qu’un flyer ressemble
au reste du projet.

La même annonce dans plusieurs formats à la fois — une affiche, un flyer, un
post, une story — est une **campagne** : un seul brief, chaque format composé pour
lui-même, les infos et les images partagées. Voir [Campagne](campaign.md).

---

## Les types

Chaque type donne au modèle la structure de ce genre de pièce. Vos mots
l’emportent en cas de conflit, et le style reste celui de votre direction.

| Type | Démarre en | Ce qu’il demande |
|---|---|---|
| `Flyer` | A4 (A6 à A3, DL, carré) | À plat ou [plié](#flyers-tailles-et-plis). Une page frappante : un titre énorme, les infos clés (date, lieu, prix) en bloc à part, des points forts, un appel à l’action imprimé en toutes lettres à côté d’un emplacement de QR code, des formes colorées qui débordent des bords. Un coupon détachable fait de champs seulement quand la demande est une inscription. |
| `Affiche` | A3 | Une page lue à trois mètres : un seul élément dominant, les infos essentielles en un bloc, aucun texte courant. |
| `Rapport` | A4 | Une couverture, un sommaire, une synthèse de chiffres clés, des pages de corps aux sections numérotées, des graphiques et un tableau, des en-têtes courants et des numéros de page. Des chiffres cohérents d’une page à l’autre. |
| `Visuel` | Diapositive 16:9 (post carré, portrait ou paysage, A4) | Une page qui EST le schéma du texte : étapes, cycle, frise, comparaison, chiffres clés, graphique… dessiné par la mise en page de Mocky à partir du contenu écrit par le modèle. Voir [Visuels](visuals.md). |
| `Documentation` | A4 | Une page de titre avec une version, une table des matières, des sections numérotées, des procédures en étapes numérotées, des encadrés note / astuce / attention, un tableau de référence. |
| `CV` | A4 | Une page en deux colonnes : profil, expériences et réalisations, formation, compétences, langues. Sobre et lisible. |
| `Facture / devis` | A4 | L’émetteur, le client, un tableau de lignes avec TVA, des totaux qui tombent juste, les conditions de paiement. Un devis reçoit un bloc « bon pour accord » fait de champs à remplir. |
| `Certificat` | A4 paysage | Un cadre décoratif, le nom du lauréat comme texte le plus visible, des signatures et un sceau. Le nom et la date deviennent des champs quand vous demandez un modèle vierge. |
| `Carte de visite` | 85 × 55 mm paysage (portrait, US paysage ou portrait) | Recto verso : le nom en plus grand, le rôle et l’entreprise au recto ; les coordonnées une par ligne au verso — ou un verso consacré à la marque. Peu de lignes, une seule idée graphique reprise sur les deux faces. |
| `Menu` | A4 (A5 à A3, DL) | À plat ou [plié](#flyers-tailles-et-plis). Entrées, plats, desserts et boissons, prix alignés, pictogrammes de régime avec une légende, une formule mise en valeur. |
| `Magazine` | A4 (A5, Letter) | Une [publication](#magazines-et-livres) : première de couverture, deux pages intérieures, quatrième — puis des pages ajoutées une à une. Hiérarchie éditoriale, colonnes, citations en exergue, folios et titres courants. |
| `Livre` | A5 (A6, A4, Letter) | Une [publication](#magazines-et-livres) : première de couverture, deux pages intérieures, quatrième — puis des pages ajoutées une à une. Composition de livre, titres courants, folios pairs à gauche. |
| `Post Instagram` | 4:5 | Une grande idée par image ; un carrousel quand il y a plus à dire (la première image accroche, la dernière appelle à l’action). |
| `Post Facebook` | 1,91:1 | Le visuel d’une annonce ou d’un événement, peu de texte — le texte du post porte le détail. |
| `Post LinkedIn` | 1:1 | Une idée ou un résultat professionnel ; un carrousel exporté en PDF est le post document de LinkedIn. |
| `Captures App Store` | iPhone 6,9 pouces (iPad 13 pouces, Google Play) | La rangée de captures de la page d’une app dans le store : cinq par défaut, chacune une légende de quelques mots au-dessus de l’app dessinée dans un cadre de téléphone. Voir [Captures App Store](#captures-app-store). |

---

## Les formats de page

Les puces de format ne montrent que les formats de la famille du type : papier et
diapositives pour un document, tailles des réseaux pour un post — et un type qui a
ses propres tailles montre celles-là : un flyer se propose en A6, A5, A4, A3, DL,
carré de 21 cm et US Letter ; une affiche de l’A4 à l’A2. Un post mis en
page pour un téléphone n’est pas la même pièce en A4, donc le composeur ne propose
jamais le saut — et un format choisi pour un rapport ne vous suit pas jusqu’au
post Instagram tapé ensuite.

| Famille | Format | Taille de la page |
|---|---|---|
| Papier | `A4` · `A4 paysage` | 794 × 1 123 px (210 × 297 mm), et tournée |
| Papier | `A3` · `A3 paysage` | 1 123 × 1 587 px (297 × 420 mm), et tournée |
| Papier | `A2` | 1 587 × 2 245 px (420 × 594 mm), une affiche de vitrine |
| Papier | `A5` · `A5 paysage` | 559 × 794 px (148 × 210 mm), et tournée |
| Papier | `A6` | 397 × 559 px (105 × 148 mm), format carte postale |
| Papier | `DL` | 374 × 794 px (99 × 210 mm), le tiers d’A4 des présentoirs |
| Papier | `Carré 21` | 794 × 794 px (210 × 210 mm) |
| Papier | `Paysage` · `Portrait` (carte de visite) | 321 × 208 px (85 × 55 mm), et tournée |
| Papier | `US paysage` · `US portrait` (carte de visite) | 336 × 192 px (3,5 × 2 in), et tournée |
| Papier | `US Letter` · `US paysage` | 816 × 1 056 px (8,5 × 11 in), et tournée |
| Papier | `Présentation 16:9` | 1 280 × 720 px — le « Grand écran » de PowerPoint et Google Slides |
| Réseaux | `Carré 1:1` | 1 080 × 1 080 px |
| Réseaux | `Portrait 4:5` | 1 080 × 1 350 px, le plus haut qu’un fil affiche en entier |
| Réseaux | `Story 9:16` | 1 080 × 1 920 px |
| Réseaux | `Paysage 1,91:1` | 1 200 × 628 px, lien partagé, Facebook, LinkedIn |
| Store | `iPhone` | 1 320 × 2 868 px, App Store, iPhone 6,9 pouces — Apple la réduit pour les autres iPhone |
| Store | `iPad` | 2 064 × 2 752 px, App Store, iPad 13 pouces |
| Store | `Google Play` | 1 080 × 1 920 px, un téléphone en 9:16 |

Les tailles papier sont en pixels CSS à 96 par pouce, qui correspondent
exactement aux points PDF : une page s’exporte à sa vraie taille de papier. Les
tailles des réseaux sont les pixels des plateformes : l’image exportée est le
fichier qu’elles demandent, tel quel.

Le modèle connaît les marges à laisser libres : 40 px sur papier, au-delà de ce
qu’une imprimante de bureau n’atteint pas ; 16 px sur une carte de visite (4 mm,
la zone de sécurité de l’imprimeur — 40 px en prendraient le cinquième), avec du
texte jusqu’à 9 px ; 64 px sur un post ; et sur une story,
les bandes du haut et du bas où l’application dessine ses propres barres.

Sur le canevas, un petit format est dessiné plus grand qu’il ne s’imprime : une
page dont le grand côté fait moins de 640 px — une carte de visite, un A6 — est
agrandie à 640 px pour que son plus petit texte se lise à côté des autres
écrans. Seul le dessin change : la page est mise en page et exportée à sa vraie
taille. Entre deux pages, le canevas écrit quelle face suit : **Verso** sur une
pièce recto verso (carte de visite, flyer, menu), **Intérieur** sur un dépliant,
sinon le numéro de page. Cette mention n’apparaît dans aucun export.

---

## Flyers : tailles et plis

Un flyer (ou un menu) se choisit par deux choses dans le composeur : sa
**taille** — les puces — et son **pli**, le menu `Pli` à côté. `Feuille simple`
est une page unique, comme avant. Les plis :

| Pli | Volets | Proposé en |
|---|---|---|
| `Dépliant 2 volets` | 2 par face, plié en deux comme une carte | A5, A4, A3, Letter |
| `3 volets roulé` | 3 par face ; le volet qui rentre est 3 mm plus étroit | A4, A3, Letter |
| `3 volets accordéon` | 3 par face, en Z | A4, A3, Letter |
| `Pli fenêtre` | 2 volets qui se referment comme des portes sur un panneau central double | A4, A3, Letter |
| `4 volets accordéon` | 4 par face | A4, A3 |

La taille est celle de la **feuille à plat** : un A4 plié en trois est une
feuille A4 paysage de trois volets DL, imprimée recto-verso. Un dépliant a donc
toujours deux pages — la face extérieure et la face intérieure — et chaque page
est une rangée de volets, dessinés par le kit de page à leur largeur exacte,
avec les lignes de pli en pointillés sur le canevas (jamais dans un export).

:::why
Le volet qui finit en couverture est une affaire de géométrie, pas d’ordre de
lecture. Sur un pli roulé, la couverture est le volet de DROITE de la face
extérieure ; sur un pli fenêtre, elle est coupée en deux aux deux bouts, sa
moitié droite imprimée à gauche. Un modèle à qui l’on demande « un trois
volets » met la face extérieure en ordre de lecture — la couverture d’abord, à
gauche — et la feuille qui revient de l’imprimeur se plie avec son dos devant.
Mocky calcule donc l’ordre une fois (`lib/folds.ts`) et dit au modèle quel
emplacement est lequel, avec sa largeur.
:::

Des mots qui passent sur un pli sont signalés comme des mots qui dépassent de la
page, et **Ajuster à la page** les rattrape de la même façon. Le PDF contient
les deux faces à la taille de la feuille : le fichier qu’un imprimeur demande.

---

## Plusieurs pages à la suite : le Parcours

Le bouton `Parcours` du composeur concerne des écrans qui s’ouvrent les uns les
autres dans un prototype — et, sur un document, les **pages qui se suivent** :

- un **flyer ou un menu** reçoit un **recto et un verso** : le recto arrête le
  regard, le verso porte le détail, les infos pratiques et le coupon ;
- un **post** devient un **carrousel** — cinq images, sauf si votre demande en
  nomme un autre nombre : l’accroche, une idée par image, l’appel à l’action,
  avec un compteur de pages et la même signature sur chacune ;
- une **story** devient une suite de stories.

Un dépliant a déjà ses deux faces, une affiche n’a pas de dos, un rapport compte
plusieurs pages par son propre brief : là, le bouton ne change rien. Éteint, rien
n’est ajouté au prompt (invariant V7).

---

## Magazines et livres

`Magazine` et `Livre` ne sont pas un écran mais une **publication** : des
feuilles qui partagent **une direction artistique à elles**. Elle commence
petite — **quatre pages** :

1. Mocky planifie ce qu’elles disent (un appel au modèle) : la **première de
   couverture**, **deux pages intérieures** (un édito et l’ouverture d’un
   reportage pour un magazine, une page de titre et la première page d’un
   chapitre pour un livre), la **quatrième de couverture**.
2. La **première de couverture** lance Muse sur la demande de la publication ;
   son dossier devient la direction de la publication.
3. **Les trois autres** sont générées sous cette direction, Muse éteinte — même
   typographie, même palette, même grille, même folio et même titre courant.

Ensuite, vous la faites grandir **une page à la fois** : générez à nouveau avec
le même type (`Magazine` ou `Livre`) dans le même projet, en décrivant la page
voulue — elle s’ajoute comme page intérieure **avant la quatrième de
couverture**, sous la même direction, avec son numéro de page et tout le
sommaire.

:::why
Un seul composant de quarante pages mises en forme, c’est un appel qui manque de
jetons à la page onze et fait régénérer tout le numéro pour une double page
ratée. Une page est une partie qu’un modèle écrit bien d’un coup, et refait
seule — et quatre suffisent pour juger une allure avant de payer le reste. Et la direction est celle de la publication, pas du projet : le numéro
d’un magazine et le flyer de sa soirée de lancement vivent dans le même projet
sans que l’un change l’allure de l’autre.
:::

La ligne de progression dit quelle feuille est en cours. Chaque feuille est un
document ordinaire sur le canevas — modifiez-la, ajustez-la, téléchargez-la — et
ses pages s’impriment dans l’ordre avec les autres.

---

## Les champs

Un blanc que quelqu’un remplit — un nom, une date, une case à cocher, un choix —
est un **champ**, pas une ligne dessinée. Sur le canevas il ressemble au reste du
dessin ; dans le PDF exporté il devient un vrai champ de formulaire, remplissable
dans n’importe quel lecteur PDF. Deux champs de même nom sur un recto-verso sont
renommés pour que chacun garde sa propre valeur.

Les types pour les réseaux n’en demandent aucun : personne ne remplit un post
Instagram.

---

## Télécharger

Le cadre d’un document porte une pastille `Télécharger`, et le menu contextuel de
l’écran une entrée `Télécharger…`. Les deux ouvrent `Télécharger le document`, avec
six boutons :

:::hotspots src=../assets/ui/fr/download.webp alt="Télécharger le document : PDF, PowerPoint / Google Slides / Canva, images PNG, PSD, SVG"
- 50,11.1 **Le format**: Le format de page du document. Le fichier se télécharge directement — sans fenêtre d’impression.
- 52.9,35.9 **PDF**: Pour imprimer ou envoyer. Le texte reste sélectionnable ; chaque champ devient un vrai champ de formulaire.
- 50,44.2 **PowerPoint / Google Slides / Canva**: Pour continuer à modifier : chaque texte en zone modifiable, chaque image dans une forme en cadre. Importez-le dans Canva, ou ouvrez-le dans Google Slides depuis Drive.
- 52.9,64.5 **Images PNG**: Pour publier : une image par page, dans un `.zip` s’il y en a plusieurs. Un post sort à ses pixels exacts.
- 29.6,77.7 **PSD**: Pour Photoshop ou Photopea : la page en un calque, chaque image dans une forme en calque à part.
- 76.3,77.7 **SVG**: Pour Figma, Illustrator ou Inkscape : chaque image dans une forme est un masque nommé qui la contient.
:::

| Bouton | Ce que vous obtenez | Pour |
|---|---|---|
| `PDF` / `PDF à remplir` | Les pages telles que dessinées — à 500 dpi pour le papier, au triple pour une diapositive et au quadruple de ses pixels pour un post, pour rester nettes zoomées comme imprimées (sur iPhone ou iPad, aussi haut que Safari le permet, environ 350 dpi en A4) — avec le texte toujours sélectionnable et chaque champ remplissable. | Imprimer, envoyer. |
| `PowerPoint · Google Slides · Canva (.pptx)` → `Textes modifiables` | Une diapositive par page : le dessin en une image sous tout le reste — l’arrière-plan de la diapositive quand la page a des images dans une forme, sinon une image que l’on peut sélectionner (Canva refusait cet arrière-plan sur une page qui n’en a aucune) — et chaque texte en zone de texte modifiable par-dessus — un titre composé sur plusieurs lignes est une seule zone, chaque ligne gardant sa taille et sa couleur. Chaque image dans une forme est une forme à part, remplie de son image : Canva l’importe comme un cadre où glisser une autre photo, PowerPoint et Google Slides comme une image à remplacer. Importez-le dans Canva, ou déposez-le sur Google Drive et choisissez « Ouvrir avec Google Slides ». | Continuer à modifier. |
| `PowerPoint · Google Slides · Canva (.pptx)` → `Tout en éléments séparés` | La même diapositive, démontée : chaque bloc de couleur, contour et dégradé simple est une forme que l’on peut recolorer, déplacer ou supprimer ; chaque photo, icône et effet qu’une forme ne sait pas dessiner (un flou, une ombre intérieure, un dégradé circulaire) est une petite image de cet élément seul ; les textes et les images dans une forme sont comme dans le fichier ci-dessus. Voir [Démonter la page](#démonter-la-page). | Retravailler le design pièce par pièce. |
| `Images PNG` | Une image par page, dans un `.zip` quand il y en a plusieurs. Un post sort exactement aux pixels de son format. | Publier. |
| `Logiciels de dessin` → `PSD` | Un calque pour la page, puis un par image dans une forme, avec son contour, son ruban et son ombre en calques à part. Le texte fait partie de la page. | Terminer dans Photoshop. |
| `Logiciels de dessin` → `SVG` | La page, et chaque image dans une forme comme un groupe-masque nommé qui la contient, avec son contour et son ruban par-dessus. Le texte fait partie de la page. | Terminer dans Figma ou Illustrator. |

Le fichier est fabriqué dans votre navigateur, page par page, et se télécharge
tout seul. Un lien `Enregistrer « {file} »` reste dans la fenêtre, parce qu’un
navigateur peut bloquer un deuxième téléchargement automatique depuis la même page.

Quand quelque chose n’a pas pu être exporté parfaitement, la fenêtre le dit sous
le lien plutôt que de le cacher : du contenu coupé au bord de la page, un texte
tourné laissé dans l’image d’une diapositive, une page dessinée par le moteur de
secours, une image ou une police qui n’a pas pu être intégrée — et, à part et
avec son site, une image que la page charge depuis un autre site. Celles-là ne
voyagent jamais : un export n’emporte que les images de Mocky ; ajoutez-les à la
bibliothèque et placez-les dans le document. Une image dans une forme qui n’a pas
pu être relue est signalée aussi : elle reste dans l’image de la page, juste, mais
pas en cadre à part.

### Envoyer vers une application

`Envoyer vers une application…` — dans cette fenêtre, dans le sous-menu Exporter d’un
écran et dans le menu Exporter de la barre — remet le fichier à un autre outil au lieu
de le télécharger. Une application se connecte une fois, dans cette fenêtre :

| Application | Ce qui arrive | Ce qu’elle demande |
|---|---|---|
| **Calendy** | Une publication avec son titre, sa date et une image par page, comme **idée à valider**. Rien n’est publié. | L’adresse de votre Calendy et un jeton — le même lien que [le calendrier de campagne](campaign.md#calendrier-éditorial). |
| **Dossier en ligne** (Nextcloud, ownCloud, kDrive, Synology…) | Le fichier choisi. Un fichier du même nom n’est jamais remplacé : le nouveau s’appelle `flyer (2).pdf`. | L’adresse WebDAV du dossier, un identifiant et un mot de passe d’application. |
| **Automatisation** (n8n, Make, Zapier, tout webhook) | Le fichier, dans le champ `file`, avec `filename`, `type`, `title`, `project` et `sentAt`. | L’adresse du webhook, et un jeton s’il en veut un. |

Les mots de passe et les jetons restent sur le serveur et ne sont plus jamais
montrés. L’adresse doit être joignable sur Internet : Mocky n’envoie pas vers une
adresse privée.

### Contrôler avant d’exporter

:::why
L’audit lit le code, et les avis de l’export arrivent avec le fichier. Aucun des
deux ne dit qu’une photo sortira à 90 dpi, qu’un numéro de téléphone est à 1 mm
de la coupe ou qu’un badge arrivera dans Canva en image : ce sont des faits de la
page rendue, et c’est avant que le fichier existe qu’il faut les connaître.
:::

En haut de la fenêtre, `Contrôle avant export` → `Contrôler` ouvre le document
comme le fait l’export et le mesure, sans créer de fichier ni appeler le modèle.
Une ligne par question :

| Contrôle | Ce qu’il mesure |
|---|---|
| `Photos` | La résolution réelle de chaque photo là où elle est dessinée — une photo qui couvre un cadre est jugée sur l’axe où elle est le plus agrandie. Sur papier en dpi : sous 150 elle sera floue, de 150 à 220 nette de loin seulement. Sur un post ou une diapositive, en part des pixels dont le fichier a besoin. Une image chargée depuis un autre site est nommée aussi : elle manque dans tous les fichiers. |
| `Marges` | Sur papier, le texte à moins de 3 mm du bord, que le massicot peut emporter. Sur une story, le texte sous les bandeaux qu’Instagram affiche en haut et en bas (250 px chacun). Les autres formats n’ont pas de telle zone. |
| `Fonds perdus` | Papier seulement : un fond ou une image qui va jusqu’au bord. Le PDF s’arrête au format exact, sans fond perdu : un imprimeur demandera 3 mm de plus, sinon un fin liseré blanc peut apparaître à la coupe. C’est une information : un design qui va jusqu’au bord n’est pas une erreur. |
| `Texte coupé` | Le texte qui dépasse de la page (avec `Ajuster à la page` juste à côté), et le texte caché par son propre cadre : au-delà d’un `overflow-hidden`, derrière des points de suspension ou une limite de lignes. |
| `QR codes` | Une case marquée « QR » sans image dedans — l’emplacement que laisse une génération — et la taille imprimée d’un vrai code : sous 2 cm, un téléphone peine. Mocky ne lit pas le code lui-même : scannez-le une fois. |
| `Mouvement et interaction` | Ce que le document porte et que seul un écran joue, et ce que le fichier montre à la place : l’animation d’un schéma (montré fini), un schéma jouable (sans ses boutons), une carte pop-up (fermée, à plat), un plan de quartier (fixe), une figure technique (au repos, sans sa commande). Une information, jamais une faute : un fichier est une image fixe. Voir [Impression, web, ou les deux](visuals.md). |
| `Fichier pour Canva` | Le nombre d’éléments que le fichier `Tout en éléments séparés` portera en image faute de forme pour les dessiner (ombres, flous, effets), et les mots penchés ou agrandis qui restent dans l’image de la page dans les deux fichiers .pptx. |

Le rapport retient la version dont il parle : après un ajustement ou une
modification, il demande à être relancé plutôt que de décrire une page qui a
changé.

### Démonter la page

:::why
Le premier `.pptx` garde le design exactement tel qu’il est dessiné, en une image
sous les mots : parfait pour changer une date, inutile pour recolorer une carte ou
supprimer un sticker. Le second rend chaque pièce du design en pièce, au prix d’un
peu de fidélité là où une diapositive ne sait pas dire ce que le CSS a dessiné.
:::

`Tout en éléments séparés` (sous le titre .pptx) parcourt la page élément
par élément, dans l’ordre où la page les peint :

| Sur la page | Dans la diapositive |
|---|---|
| Une couleur de fond unie | La couleur de fond de la diapositive. |
| Un bloc de couleur, une carte, un badge, la forme d’un bouton, un cercle | Une forme : son remplissage, ses coins arrondis, son contour (plein, tirets ou pointillés) et son ombre. |
| Une bordure d’un seul côté (un filet sous un titre) | Une barre fine. |
| Un dégradé linéaire simple | Une forme remplie d’un dégradé. |
| Une photo, une icône, un flou, un masque, un dégradé circulaire, une image posée en fond, un élément tourné | Une image de cet élément seul, recadrée à ce qu’il dessine. |
| Une image dans une forme | Un cadre, comme dans l’autre `.pptx`. |
| Le texte | Des zones de texte modifiables, au-dessus. |

Ce que rien de tout cela ne décrit (les puces d’une liste, un contour) est gardé
en petites images tout en bas plutôt que perdu. Quand une page ne peut pas être
démontée, elle sort comme dans l’autre `.pptx`, et la fenêtre dit laquelle.

À savoir : une forme qui dépasse du bord de la page est entière dans la
diapositive (un logiciel la montre au-delà du bord, là où la page la coupait) ;
un groupe dessiné en transparence est remplacé par chacune de ses pièces à cette
transparence ; et une image dans une forme n’est un cadre que si sa photo a pu
être relue.

### Les images dans une forme, dans les fichiers

:::why
Un post fait dans Mocky se termine souvent ailleurs, avec les vraies photos.
Chaque image dans une forme sort donc comme un élément à part, dans sa forme :
une autre photo prend sa place sans que personne ne redessine le cadre.
:::

Quand le document contient des images dans une forme (voir [Des images dans une forme](#des-images-dans-une-forme)),
chacune est nommée d'après sa place et sa forme (« Cadre 2 — Polaroid ») et
voyage à part :

| Fichier | L'image dans une forme est… | Pour la remplacer |
|---|---|---|
| PowerPoint / Google Slides / Canva (les deux fichiers) | une forme remplie de son image, au-dessus de la page | Dans Canva, déposez une photo dessus : c'est un cadre. Dans PowerPoint ou Google Slides, changez l'image. |
| PSD | un calque de l'image, dans sa forme | Placez une photo au-dessus de ce calque, puis Alt + clic entre les deux : un masque d'écrêtage. |
| SVG | un groupe-masque nommé qui contient l'image | Remplacez l'image dans le groupe. |

Un cadre qui attend encore son image sort avec une image d'attente grise, prête
à être remplacée. Un document de plusieurs pages donne un PSD ou un SVG par
page, dans un `.zip`. Comme le PDF et le PowerPoint, ils sont dessinés au double
des pixels d'un post, pour rester nets quand un logiciel les affiche en grand.
Dans le PSD et le SVG, le texte fait partie de l'image de la page ; pour
modifier les mots, prenez le téléchargement PowerPoint.

---

## Quand le contenu dépasse de la page

Une page a une seule taille, et le modèle l’écrit sans la voir rendue : il peut
deviner une hauteur, et la deviner trop longue. Quand un texte ou un champ finit
au-delà du bord d’une page, Mocky le dit — une notice nomme le document et la page
— parce que sur papier ce contenu est tout simplement coupé.

:::hotspots src=../assets/ui/fr/docmenu.webp alt="Le menu contextuel d’un document"
- 50,3.5 **Modifier par message**: Sélectionne le document et place le curseur dans le composeur.
- 50,8.5 **Peaufiner**: Confronte le design à des règles nommées et corrige ce qu’il trouve.
- 50,13.4 **Régénérer une variante**: La même demande à nouveau, pour un autre design.
- 50,43 **Ajuster à la page**: Un document seulement : quand le contenu dépasse d’une page, le mesure et demande au modèle de regagner la place. Gardé seulement s’il tient mieux.
- 50,49.3 **Exporter ›**: `Télécharger…` — PDF à champs remplissables, PowerPoint / Google Slides / Canva, images PNG, PSD ou SVG — et le `.tsx`.
- 50,54.2 **Partager**: Un lien public temporaire et un QR code.
- 50,70.4 **Notes**: Des notes privées sur cet écran, jamais envoyées à un modèle.
- 50,96.5 **Supprimer l’écran**: Une confirmation, et il disparaît.
:::

**Clic droit sur le document → `Ajuster à la page`** demande au modèle de regagner
la place. Ce n’est ni une modification ni un polissage :

1. Le document est rendu hors écran et mesuré comme l’export le lit : combien de
   pixels au-delà de quel bord, et quels mots sont dehors.
2. Le modèle reçoit ces chiffres et une consigne stricte — resserrer les
   espacements, puis les images, puis les titres trop grands ; garder chaque
   section, le texte, la palette et le nombre de pages.
3. La réponse est rendue et mesurée à nouveau **avant** que rien ne soit écrit.

| Résultat | Ce qui se passe |
|---|---|
| Tout tient | La nouvelle version remplace l’ancienne. `Revenir à la version précédente` l’annule. |
| Plus près, mais encore au-delà | La nouvelle version est gardée, et la notice donne ce qui reste, en pixels. Vous pouvez l’ajuster à nouveau. |
| Pas mieux, pire, ou un autre nombre de pages | Rien ne change, et la notice le dit. |

Un appel au modèle par clic, jamais relancé tout seul. Ajouter une page fait un
autre document, donc c’est à vous de le demander, dans le composeur.

:::quiz
Vous lancez `Ajuster à la page`, et la réponse du modèle ne tient qu’en ajoutant une deuxième page. Que fait Mocky ?
- Il garde la version à deux pages, puisque tout tient désormais
- [x] Il garde l’original, et dit que l’ajustement n’a pas marché
- Il vous demande laquelle garder
> Un autre nombre de pages fait un autre document : la réponse est refusée, aussi bien tienne-t-elle. Demandez une deuxième page dans le composeur si c’est ce que vous voulez.
:::

---

## Les posts pour les réseaux sociaux

Un post est une image ou un **carrousel** de plusieurs : chaque `<Page>` est une
image, balayée une à une, et chacune doit tenir seule. Le téléchargement `Images
PNG` les donne numérotées, à la taille de la plateforme ; pour LinkedIn, le
téléchargement PDF est un post document tout prêt.

Une story fait 9:16, et le modèle garde le texte hors des bandes que l’application
couvre en haut (progression, nom) et en bas (champ de réponse).

## Captures App Store

:::why
Un store vérifie les pixels de chaque capture et refuse toute autre taille, et
c’est la rangée de captures qui décide d’une installation. Les tailles sont donc
celles des stores, tenues à part de celles des posts, et chaque capture doit
vendre une seule chose.
:::

Le type `Captures App Store` fait la rangée de captures d’une app pour son
store : cinq pages par défaut (dix au plus), chacune un bénéfice — une légende de
trois à six mots en très grand, au-dessus de l’écran de l’app dessiné dans un
cadre de téléphone, le même cadre sur chaque page, un même fond qui court sur
toute la rangée. La première est la vitrine ; rien d’inventé (pas de prix, pas de
note que la demande n’a pas donnée, pas de badge de store).

Il démarre sur la taille **iPhone 6,9 pouces**, celle qu’App Store Connect
demande et réduit pour tous les iPhone plus petits ; les puces proposent à la
place l’**iPad 13 pouces** et la taille **Google Play** d’un téléphone. Une
rangée pour un autre store est une nouvelle génération avec cette puce : une
page iPad n’est pas une page iPhone agrandie, son cadre et ses proportions lui
sont propres. Le téléchargement `Images PNG` donne les pages numérotées, exactement à la taille
du store. Ces tailles ne sont jamais proposées pour un post, ni les tailles de
post pour des captures.

### Des images dans une forme

:::why
Un post, c'est surtout une image, et une image découpée en blob, en arche ou en
polaroid fait la moitié du style d'un post. Le modèle ne dessine aucune de ces
formes lui-même : un long tracé SVG écrit par un modèle se fait couper et casse
le rendu.
:::

Une image peut se placer dans un **cadre**, une forme qui la découpe comme un
masque d'écrêtage dans un logiciel de retouche. Demandez-le dans la consigne
(« la photo dans un blob », « un polaroid », « un collage de trois photos en
arches »). Les formats réseaux sociaux le proposent toujours au modèle ; sur les
autres pages, ce sont ces mots qui le proposent.

Il y a 73 cadres, en quatre familles :

| Famille | Cadres |
|---|---|
| Géométriques | cercle, rectangle arrondi, squircle, triangle, losange, pentagone, hexagone, octogone, étoile, éclat, cœur, arche, dôme, pilule, goutte, bouclier, croix, parallélogramme, fleur, feuille, quart de cercle, trapèze, chevron, flèche, étoile à six branches, scintillement, trèfle, croissant de lune, coin coupé, biseau, œuf, nuage, dossier, pixel, coins crantés, coins creusés, arcade, pièce de puzzle |
| Organiques | huit blobs, tache, galet, flaque |
| Vagues et bords | vague en bas, vague en haut, vagues des deux côtés, festonné, zigzag, déchiré, courbe en bas, courbe en haut, zigzag en bas, coup de pinceau, drapeau, timbre festonné |
| Cadres photo | polaroid, timbre, pellicule, ticket, bulle, photo scotchée, tirage à bords déchirés, passe-partout ovale, fenêtre de navigateur, téléphone, diapositive, cadre doré |

Un cadre garde en vue la partie importante de l'image (un visage en haut, par
exemple), et peut recevoir un contour, une ombre douce qui suit la forme et une
légère inclinaison. Sans image, la forme est dessinée en gris pour réserver la
place.

Pour changer un cadre ensuite, clic droit sur l'écran, puis `Cadres…` : la
forme, l'image, le cadrage et l'ombre d'un cadre, et `Mettre dans un cadre` pour
les images simples de l'écran. Le code de l'écran est modifié directement, sans
appel au modèle, et `Revenir à la version précédente` l'annule.

---

## Formes décoratives

Chaque document se voit proposer `<Ornament>`, environ 300 formes de cinq
sortes :

- **Des formes pleines** (145) : des blobs, des éclats et les autres formes des
  cadres, le vocabulaire abstrait d'une affiche Bauhaus, suisse ou Memphis —
  une arche, un arc-en-ciel, un quart d'anneau, une cible, deux demi-cercles,
  une lentille, un œil, un camembert, un sceau, un engrenage, des fleurs, des
  étoiles, un soleil, un astérisque et une croix épais, un sablier, un nœud
  papillon, un escalier, des rubans — et des pièces modulaires : doubles arches,
  portail, coulures, éclair, triskèle, éventail, couronne, rangée d'arches,
  anneaux carré, octogonal, triangulaire ou en pilule, grille de 3 × 3, cube,
  labyrinthe.
- **Des formes fluides** (25), en deux couleurs : un blob organique avec un
  ruban, un anneau ou des bulles dans la seconde couleur de la page (`accent`)
  — un ruban liquide, une planète, un blob drapé, une rosette, une bannière.
- **Des traits** (88) : comme tracés à la main — une vague ou un double
  soulignement sous un mot, un cercle griffonné autour d'un prix, des flèches,
  une spirale, une échelle, un infini, un trajet pointillé, un signal — et des
  cadres décoratifs à poser sur une image ou un bloc : coins, coins arrondis ou
  en pétales, une mire, un billet à souche, une double fenêtre, un cadre ondulé
  ou drapé — et des compositions de nombreuses formes en contour seulement :
  un groupe de blobs, des galets empilés, un cercle de galets, des bulles, un
  ensemble Memphis ou Bauhaus, des formes géométriques éparpillées.
- **Des textures** (46) : points, grilles, rayures, diagonales, damiers, trame,
  vagues, confettis, écailles, briques, nid d'abeille, cubes isométriques,
  chevrons, rayons de soleil, tartan, moulinets, arlequin, éventails Art déco,
  code-barres, circuit, grecque, cercles concentriques, papier millimétré,
  vagues de pixels.
- **Des signes animés** (17) : chargements et pulsations — des points en
  orbite, des barres, un anneau coupé, des ondes, un éventail qui tourne. Ils
  restent immobiles dans un document, avec le mouvement réduit, avec
  `Sans animation` et dans tous les exports.

Toute forme pleine ou fluide peut aussi être tracée en contour seulement
(`outline`) : un trait qui garde son épaisseur à toute taille, pour une page
légère, comme dessinée au trait.

Demandez « formes décoratives »,
« gribouillis », « confettis » ou « un fond à motif » sur un écran ordinaire et
il y est proposé aussi.

Le modèle choisit un nom et une couleur de la palette de la page ; la forme est
dessinée par Mocky, de la même façon dans l'aperçu, le PDF et les exports en
image. Un trait garde son épaisseur quelle que soit sa taille, et une texture
est coupée à sa boîte plutôt qu'étirée, si bien que ses points restent ronds.
Les formes ne sont que du décor : cachées aux lecteurs d'écran, elles ne portent
jamais de texte.

---

## En mode démo

Avec `Appareil` activé, la démo montre un document comme il sera vu :

- **Un document imprimé** est tenu dans une main, dessinée du même trait que les
  cadres d’appareil, une page à la fois avec un sélecteur de page dessous.
- **Un post** s’affiche sur un téléphone, dans son fil : une ligne d’auteur,
  l’image sur toute la largeur de l’écran, les actions et la légende — sous
  l’image sur Instagram, au-dessus sur Facebook et LinkedIn — et le post suivant
  qui commence. Un carrousel montre son compteur et ses points ; les flèches sous
  le téléphone tournent les pages.
- **Une story** remplit l’écran du téléphone, avec ses segments de progression et
  le champ de réponse.
- **Une présentation** n’a pas de cadre : elle se projette, elle ne se tient pas.

Un flyer, tenu :

:::hotspots src=../assets/ui/fr/demo-hand.webp alt="Le mode démo : un flyer tenu dans une main"
- 30.4,3.5 **Appareil**: Activé pour un document imprimé : il est tenu dans une main, du même trait que les appareils.
- 44,46.5 **La page**: Le vrai document, une page à la fois ; un sélecteur de page apparaît dessous s’il y en a plusieurs.
- 58.8,63.6 **La main**: Seul le pouce se pose sur la feuille, le long du bord ; le reste de la page reste cliquable.
- 50,95.3 **Légende**: Le format de page.
:::

Un carrousel, dans son fil :

:::hotspots src=../assets/ui/fr/demo-phone.webp alt="Le mode démo : un carrousel Instagram sur un téléphone, dans son fil"
- 40.7,23.1 **Ligne d’auteur**: Le fil dessiné autour du post : générique, à l’encre du téléphone — ni logo, ni interface copiée.
- 50,43.2 **Le post**: Sur toute la largeur de l’écran, là où la plateforme le place.
- 59,27.7 **Compteur du carrousel**: La page affichée et la longueur du carrousel.
- 40.4,62.9 **Actions et légende**: Sous l’image sur Instagram ; au-dessus sur Facebook et LinkedIn.
- 50,94.7 **Pages**: Tourne les pages du carrousel. Une story, elle, remplit l’écran.
:::

L’application dessinée est volontairement générique — aucun logo, aucune
interface copiée. Elle dit où l’image vivra et laisse l’œil sur l’image.
