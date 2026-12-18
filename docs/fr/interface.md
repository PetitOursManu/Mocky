---
description: Ce que fait vraiment chaque contrôle, lesquels se confondent, et lesquels consomment des jetons.
source_hash: 6f01bcd53ac7
---

# L’interface

Mocky affiche énormément de contrôles, et presque aucun ne porte un verbe.
C’est délibéré — un outil de canevas qui expliquerait chaque bouton serait un mur
de texte — mais cela laisse un trou que cette page vient combler : **ce que fait
réellement chaque contrôle, lesquels se confondent entre eux, et lesquels
consomment des jetons.**

Ce n’est pas une visite guidée. On suppose que vous voyez le bouton ; on vous
dit ce que vous ne voyez pas.

---

## Comment lire cette page

Chaque icône ci-dessous est la vraie, tracée à partir des mêmes chemins que
l’interface qui tourne (`src/ui/Icon.tsx`). Si un bouton de votre fenêtre
ressemble à l’icône du tableau, c’est ce bouton-là.

Chaque libellé est cité tel quel depuis `src/i18n/fr.ts` et
`src/i18n/parts/*.ts`. L’interface anglaise n’est pas une traduction de la
française — les deux sont rédigées — donc si vous faites tourner Mocky en
anglais, lisez `interface.md` plutôt que de retraduire.

Le coût est la dernière colonne de chaque tableau :

| Coût | Ce que ça veut dire |
|---|---|
| **libre** | Rien ne sort du navigateur. Un état qui bascule, un calcul local, un fichier écrit de mémoire. |
| **serveur** | Un aller-retour vers le backend Mocky. Aucun modèle, aucun jeton — mais il faut que le backend réponde. |
| **modèle** | Consomme des jetons. Chacun est derrière un clic explicite ; aucun ne se déclenche tout seul. |
| **image** | Appelle le fournisseur d’images. Plus lent et plus cher qu’un appel de texte. |

Un récapitulatif de tout ce qui appelle un **modèle** se trouve
[en fin de page](#tout-ce-qui-consomme-des-jetons).

---

## La navigation principale

La barre en haut de toutes les routes. Rien ici ne touche au contenu d’un
projet : ce n’est que navigation, thème et compte.

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| | **Mocky** (marque) | `Accueil Mocky` — retour à la liste des projets. | libre |
| | Nom du projet (fil d’Ariane) | **Deux contrôles différents sous un seul libellé.** Hors du projet, c’est `Revenir au projet`. Dans le projet, il devient un champ : `Renommer le projet`. Entrée ou la perte du focus valide, Échap annule. | libre |
| | `Accueil` | La liste des projets. | libre |
| | `DESIGN.md` | L’éditeur pleine page de la direction artistique. | libre |
| | `Média` | La bibliothèque d’images en page plutôt qu’en modale. | libre |
| | `Réglages` | Un menu à gauche, comme celui de l’Admin. **Sur votre compte** (retrouvé dans chaque navigateur) : `Modèle de texte` (la connexion au fournisseur, dont seule la clé reste dans ce navigateur), `Mes marques`, `Mon compte`, `Applications connectées` (Calendy, les dossiers WebDAV et les webhooks qui reçoivent un export, Sprixy) et `Assistants connectés`. **Dans ce navigateur** : `Ce navigateur` — la langue et `Son de fin de génération`, un carillon bref quand une génération se termine alors que Mocky n’est pas l’onglet affiché (plus grave si elle a échoué), avec ✓ ou ⚠ dans le titre de l’onglet jusqu’à votre retour. | libre |
| | `Admin` | Rendu seulement si votre compte est administrateur — et la route revérifie, si bien qu’une URL tapée à la main tombe sur `Réservé aux administrateurs.` et non sur le panneau. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg> | `Docs` | La seule entrée qui soit un vrai lien : elle ouvre `https://mocky-docs.emanuelvigreux.fr` dans un nouvel onglet. La petite flèche est là pour le dire. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg> | Thème | `Passer au thème Papier` / `Passer au thème Encre`. **L’icône est la destination, pas l’état courant** : un soleil veut dire « aller vers le clair », et il s’affiche pendant que vous êtes dans le thème sombre. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0"/></svg> | Compte | `Connecté — cliquez pour vous déconnecter`. Une confirmation est demandée d’abord ; vos projets restent dans votre compte et le navigateur oublie sa copie, pour que la personne suivante sur un ordinateur partagé ne les récupère pas. | libre |
| | `Se connecter` | Ouvre la modale d’authentification. `Connectez-vous pour retrouver vos projets sur tous vos appareils`. | libre |

**Quitter un projet n’est pas sans conséquence, même si le bouton l’est.**
`Accueil`, `DESIGN.md`, `Média`, `Réglages` et `Admin` démontent tous la vue
projet, et son nettoyage annule la génération en cours ainsi que toutes les
réparations en vol. Si Mocky est en train de fabriquer un écran, ce clic
l’annule.

### Le bandeau replié

Sous `md`, la rangée se réduit à trois contrôles : l’indicateur de
synchronisation, la bascule de thème, et <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> `Menu de navigation`, qui
ouvre un tiroir. Le tiroir rejoue les mêmes routes en lignes de 44 pixels,
ajoute `Docs` en lien, et suffixe la ligne de compte par `Se déconnecter` — le
seul libellé que l’en-tête large n’affiche pas, parce que là-bas le bouton de
compte *est* le bouton de déconnexion.

Sur un téléphone, `Réglages` et `Admin` s’ouvrent avec un bouton `‹ Retour` en
haut, et le geste retour du téléphone se déplace désormais **dans** Mocky :
chaque route (l’accueil, un projet, Média, Réglages, Admin…) est une entrée de
l’historique du navigateur, si bien que Retour depuis Réglages ramène là où vous
étiez au lieu de quitter Mocky pour la page d’avant. Le bouton et le geste sont
la même action. Un panneau d’Admin ou une section de Réglages n’est pas une
entrée — onze panneaux ouverts à la suite feraient sinon onze retours pour
sortir. Dans Admin, la liste des panneaux est un menu déroulant qui reste en haut
de la fenêtre pendant le défilement : il nomme le panneau ouvert, et un appui
déplie les onze avec leurs icônes et leurs badges.

---

## La page des projets

### L’en-tête

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3"/></svg> | `Rechercher un projet…` | Filtre sur le nom du projet **et sur le nom et la demande de chacun de ses écrans**. Un projet dont vous ne vous rappelez pas le nom se retrouve par ce que vous aviez demandé dedans. Pas rendu du tout à cinq projets ou moins. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h10M10 12h10M10 18h10M4 5h2v2H4zM4 11h2v2H4zM4 17h2v2H4z"/></svg> | `Dossiers` / `Masquer les dossiers` | Affiche ou masque l’arborescence des dossiers. Sous 1024 px, c’est un panneau sous l’en-tête, fermé par défaut ; à partir de 1024 px, c’est la barre latérale, ouverte par défaut. Chaque largeur retient son propre choix, dans ce navigateur. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `Nouveau dossier` | Crée un dossier dans celui que vous regardez. Il peut rester vide. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/></svg> | `Ranger automatiquement` | À la racine seulement, quand des projets y sont encore et qu’il y a des dossiers où les mettre : le modèle de décision les range ([comment](decision-model.md#ranger-les-projets)). Une ligne sous l’en-tête dit combien ont bougé. | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M4 12h16"/></svg> | `Nouveau projet` | Crée le projet et l’ouvre aussitôt. Un projet à la racine se range seul dès son premier écran, sur un compte qui a un modèle de décision. | libre |

À côté du titre, une étiquette dit **à quel forfait est le compte** — Gratuit,
Standard ou Plus ([les forfaits](free-plan.md)) — avec ce qu’il veut dire dans son
infobulle ; la barre du haut la porte aussi, hors d’un projet.

### La barre de sélection

Chaque projet porte une case à cocher : discrète au repos, elle apparaît au
survol de la carte et reste visible dès qu’un projet est coché (toujours visible
sur un écran tactile). Il n’y a plus de mode sélection à activer. La barre
apparaît, collante, dès qu’un projet est coché ; `Échap` ou son `✕` décoche tout.
Son compteur — `3 projets cochés` — est une poignée : glissez-le sur un dossier,
une ligne de l’arborescence ou une étape du chemin, et tous les projets cochés
partent d’un coup. Glisser n’importe quelle carte cochée fait de même.

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| | `Tout cocher` / `Tout décocher` | **Coche ce qui est visible, pas ce qui existe.** Avec une recherche active, le lot est le résultat de la recherche — c’est ainsi qu’on supprime « tout ce qui s’appelle brouillon » sans cocher onze cases. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `Classer` | Ouvre le dialogue de classement pour les projets cochés. Désactivé si rien n’est coché. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Supprimer` | Confirmation à deux lignes : le nombre de projets, puis le nombre d’écrans qu’ils contiennent, quand ils en contiennent. Désactivé si rien n’est coché. | libre |

Les cases à cocher elles-mêmes sont dessinées, avec un vrai `<input>` dessous.
Ce n’est pas de la coquetterie : une case native peint la couleur d’accent du
système d’exploitation, la seule couleur de la page que le thème n’atteint pas.

### À la une, index, brouillons

Le dernier projet touché ouvre la page en grande carte — son image, son nom, la
demande qui a fait son premier écran, `Ouvrir`. Les autres suivent en grille de
cartes (d’une à quatre colonnes selon la fenêtre), chacune avec son image, son
nom, cette demande, son nombre d’écrans et son âge, et deux boutons : le classer,
le supprimer. Les dossiers s’imbriquent comme sur un ordinateur. L’arborescence (à gauche, ou sous `Dossiers` sur une fenêtre étroite) et le chemin au-dessus de la grille montrent toujours où vous êtes, et acceptent tous deux un dépôt. Les dossiers du niveau courant viennent toujours en premier, avant la une et les projets. Chaque compte démarre avec trois dossiers — **Réseaux sociaux**, **Travail**, **Perso** — dans la langue de celui qui lit tant qu’on ne les renomme pas ; un dossier par défaut supprimé le reste. **Un projet vide n’est jamais affiché** : celui qu’on ouvre et qu’on quitte sans écran est supprimé aussitôt, et celui resté vide ailleurs (un autre onglet, un assistant) au bout d’une heure sans modification — un projet qui porte un brief de campagne, un texte à illustrer ou le plan d’une publication n’est pas vide. Supprimer un dossier ne supprime aucun projet : son contenu remonte d’un niveau.

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg> | `Ouvrir` | Ouvre le projet. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Supprimer le projet` | Une confirmation, qui nomme le projet. | libre |
| | Vignette de la une | Cliquable, mais délibérément **pas** un bouton : c’est un `div` marqué `aria-hidden`, parce qu’elle double le contrôle `Ouvrir` juste à côté. Un élément focusable et masqué aux technologies d’assistance est une faute, pas un raccourci. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4"/></svg> | `Renommer le dossier` | Sur la carte d’un dossier ou à côté du chemin. `Déplacer le dossier` et `Supprimer le dossier` sont juste à côté. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `Classer « {name} »` | Classe ce projet-là seulement. | libre |

### Trier

`Trier`, à droite du chemin, ordonne les projets du dossier où vous êtes :
`Dernière modification` (par défaut), `Date d’ajout`, `Nom` ou `Nombre d’écrans` ;
la flèche à côté inverse l’ordre. Chaque dossier garde son propre choix, dans ce
navigateur — un dossier client trié par nom et un dossier en cours trié par
dernière modification ne se défont pas l’un l’autre. Les dossiers ne sont pas
triés avec les projets : ils viennent toujours en premier, par nom. La une n’est
affichée que dans l’ordre par défaut, puisque « le dernier projet touché » posé
au-dessus d’une liste triée par nom passerait pour une erreur.

### L’arborescence des dossiers

Chaque ligne affiche le nombre de projets du dossier, sous-dossiers compris. Les
dossiers sont toujours triés par nom : il n’y a pas d’ordre manuel à entretenir.

| Geste | Ce qu’il fait |
|---|---|
| Clic | Entre dans le dossier. Le chevron l’ouvre ou le ferme sans y entrer. |
| `+` (au survol, toujours visible sur un écran tactile) | Crée un sous-dossier à cet endroit. Sur `Tous les projets`, un dossier au premier niveau. |
| `⋯`, ou un clic droit | `Nouveau sous-dossier`, `Renommer le dossier`, `Déplacer…`, `Supprimer le dossier`. |
| Double-clic, ou `F2` | Renomme sur place : `Entrée` garde le nom, `Échap` l’abandonne. |
| `↑` `↓`, `Début` `Fin` | Parcourt les lignes. L’arborescence ne compte que pour un arrêt de `Tab`. |
| `→` / `←` | Ouvre un dossier, puis y entre ; le ferme, puis remonte à son parent. |
| `Entrée` | Entre dans le dossier. |

### Déplacer

Glissez un projet, les projets cochés ou un dossier sur un dossier, une ligne de
l’arborescence ou une étape du chemin. Une ligne de l’arborescence se glisse aussi : un dossier se
déplace depuis l’arborescence dans un autre, ou sur `Tous les projets`. Pendant
le glisser, l’endroit sous le pointeur dit ce que ferait le dépôt : vert acide et
`Déposer ici` s’il déplacerait, rouge et `Impossible` si une règle le refuse (un
dossier dans lui-même, ou trop profond), rien s’il y est déjà. Dans un dossier
ouvert, une ligne en pointillés montre où le dossier déposé prendra place dans
l’ordre des noms. S’attarder un peu plus d’une demi-seconde sur un dossier fermé
l’ouvre : c’est ainsi qu’on atteint un dossier trois niveaux plus bas d’un seul
glisser.

Un écran tactile ne glisse pas. `Classer` sur chaque carte de projet (la une
comprise), `Déplacer le dossier` sur chaque carte de dossier,
et `Déplacer…` dans le menu `⋯` d’une ligne de l’arborescence ouvrent la même
arborescence sous forme de liste : un clic sur une ligne suffit. Un dossier ne
peut pas être déplacé dans lui-même.

## L’espace de travail d’un projet

À partir de `md` (768 px), un projet tient en trois colonnes sous une seule
barre, comme dans la référence dont la refonte est tirée :

| Où | Quoi |
|---|---|
| **La barre du haut** | Le logotype (retour aux projets), `Projets / nom` (cliquez le nom pour le renommer), puis les outils du projet : les modes de la toile — `Sélectionner`, `Lier`, `Interagir`, `Modifier`, `Annoter` — puis, avec exactement un écran sélectionné, les outils de cet écran (voir [Le cadre d’un écran sélectionné](#le-cadre-dun-ecran-selectionne)), puis `Démo`, `Partager ▾`, `Exporter ▾` et l’interrupteur de l’inspecteur. La navigation du site (DESIGN.md, Média, Réglages) est à un clic, sur le logotype. |
| **À gauche : l’atelier de création** | Le composeur en colonne au lieu d’une barre flottante : un titre qui dit ce que fera le prochain message (`Nouvel écran`, ou `Modifier l’écran` quand des écrans sont sélectionnés), le composeur lui-même, `Créer aussi` (`Campagne`, `Illustrer un texte`, les films `Motion Ultra`), et les quatre derniers écrans créés — cliquez-en un pour le cadrer sur la toile. |
| **Au centre : la toile** | Toute sa hauteur : plus rien ne flotte sur le bas des écrans. La barre de zoom est en bas à gauche ; `Cadre` (le contour d’iPhone) en bas à droite, et seulement quand le projet a un écran mobile. |
| **À droite : l’inspecteur** | Une barre de sept icônes toujours présente — `Style`, `Versions`, `Audit`, `Validation`, `Campagne`, `Illustrer`, `Liens` — et le panneau que l’icône allumée ouvre à côté. Cliquez une icône pour ouvrir son panneau, recliquez-la (ou `✕`) pour le replier dans la barre. Le panneau est une colonne à partir de `xl` (1280 px), ouvert sur `Style` à l’ouverture d’un projet ; plus étroit, il flotte sur la toile à côté de la barre. Une ligne d’état, en bas, dit si Mocky travaille. |

**`Partager ▾`** réunit le partage et la validation : `Lien vers l’écran (QR
code)` pour l’écran sélectionné, et `Envoyer en validation…`, qui ouvre le
panneau de validation dans l’inspecteur. Le nombre à côté, ce sont les
commentaires du client pas encore lus.

**`Exporter ▾`** réunit toutes les façons dont quelque chose quitte Mocky : le
projet exécutable (`Prêt pour shadcn`, `Tailwind seul`, `daisyUI`, chacun en
`.zip`), l’écran sélectionné (PNG, PowerPoint, `.tsx` — ou `Télécharger…` pour un
document), la médiathèque, et `Envoyer vers une application…`, qui remet le fichier
à Calendy, à un dossier en ligne ou à une automatisation
([comment](documents.md#envoyer-vers-une-application)). Le menu d’un écran garde les
mêmes exports sous `Exporter ›`.

**La barre au-dessus de la toile** — `Toile`, c’est là où vous êtes ; `Code`
ouvre la source de l’écran sélectionné (un seul écran sélectionné). `Cadre` (le contour d’iPhone) s’y
trouve quand le projet a un écran mobile. L’extrémité droite dit si votre
travail a atteint le serveur — `Toutes les modifications enregistrées`,
`Enregistrement…`, ou un échec — `Espace plein` quand le compte a utilisé
l’espace qu’un administrateur a donné à ses projets. Les projets vivent sur le
serveur, pas dans le navigateur : un changement qui n’est pas arrivé n’est que
dans cet onglet, et le fermer demande d’abord. L’aide de la toile (ce que fait un clic dans le
mode en cours) passe dans le coin en bas à droite.

**Les outils de l’écran sélectionné** — avec exactement un écran sélectionné, un
groupe apparaît dans la barre du haut, après les modes de la toile, avec ce
qu’on fait le plus souvent à un écran. Plus rien ne flotte sur la toile pour
cela : les outils d’un écran étaient en trois endroits — une barre au-dessus de
la toile, une rangée d’icônes sur l’étiquette du cadre, le menu — et lequel
portait quoi relevait de l’histoire. Ils sont listés sous
[Le cadre d’un écran sélectionné](#le-cadre-dun-ecran-selectionne).

Sous `md`, l’espace se replie : la barre d’outils flottante décrite ensuite (une
barre pleine largeur sur un téléphone, au-dessus de la bande des écrans), et le
composeur en panneau le long du bas de la toile. Le panneau se replie sur une
ligne — sa poignée — pour montrer le projet, et se déplie d’un appui ; il démarre
replié dans un projet qui a des écrans, et se replie de lui-même quand une
génération commence. Déplié, il montre le champ et ses boutons ; `Options`
déplie le format, les puces et le brief de Muse, qui prenaient sinon toute une
petite fenêtre. Sur un téléphone, les écrans s’affichent un à la fois : les
flèches de chaque côté (ou un balayage à côté de l’écran) passent au précédent
ou au suivant, et `2 / 5` dit où vous en êtes. L’`Exporter` de la barre d’outils contient les
mêmes lignes que celui de la barre du haut. Il n’y a pas là de barre du haut
pour porter les outils d’un écran : son menu les porte tous.

---

## La barre d’outils du projet

Sous `md` seulement — à partir de `md`, ses outils sont dans la barre du haut
(ci-dessus). En haut à gauche du canevas, et l’endroit le plus dense du produit. Trois
défenses la maintiennent à l’écran : les libellés disparaissent sous `md`, tout
ce qui suit `Modifier` se replie dans `Plus`, et la rangée défile d’elle-même
plutôt que de pousser la page de côté.

:::hotspots src=../assets/ui/fr/toolbar.webp alt="Les outils du projet, dans la barre du haut"
- 2.8,50 **Sélectionner**: Aucun mode : un clic sélectionne un écran. Coupe le mode qui était actif.
- 6.5,50 **Lier**: Choisissez un élément dans un écran et tirez un câble jusqu’à l’écran qu’il doit ouvrir.
- 10.2,50 **Interagir**: Tous les aperçus deviennent cliquables d’un coup.
- 14,50 **Modifier**: Cliquez un élément pour le changer ou le supprimer ; Maj ou Ctrl + clic pour en sélectionner plusieurs.
- 17.7,50 **Annoter**: Découpez une zone d’un écran vers le composeur, en référence numérotée.
- 63.8,50 **Démo**: Joue le prototype, dans un cadre d’appareil. Voir [Le mode démo](interface.md#le-mode-demo).
- 75.2,50 **Partager**: Un lien vers l’écran sélectionné, ou le projet envoyé en validation.
- 88.7,50 **Exporter**: Le projet exécutable en `.zip`, l’écran sélectionné, les médias.
- 97.6,50 **Inspecteur**: Affiche ou masque la colonne des panneaux, à droite.
:::

### Les trois qui ne se replient jamais

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg> | `Retour` | Quitte le projet. Comme plus haut : cela annule la génération en cours. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> | `Lier` | `Relier les écrans entre eux`. Cliquez un élément dans un écran, puis choisissez la destination. L’activer désactive `Modifier` et `Annoter` — et ferme `Système` ou `Audit`, car la liste des liens qu’il ouvre veut la même place qu’eux. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4"/></svg> | `Modifier` | `Cliquez un élément dans un écran, puis décrivez le changement — sans écrire de code`. Également exclusif des deux autres. | libre |

L’exclusivité est le fond du sujet : ces trois modes donnent trois sens
différents au même clic dans un écran, et deux à la fois n’en donneraient aucun.

### Les dix derrière « Plus »

Rendus en boutons à partir de `md`, en lignes de menu en dessous — depuis une
seule liste, pour que les deux ne puissent jamais diverger. <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> `Plus`
lui-même n’existe que sous `md`.

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V13m-9 0a1.5 1.5 0 0 0-3 0v2a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-4"/></svg> | `Interagir` | `Rendre tous les écrans interactifs (boutons cliquables, animations)`. Donne le pointeur à **tous** les aperçus d’un coup. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg> | `Annoter` | `Découper une zone d’un écran et l’envoyer au chat comme référence numérotée`. Le rectangle que vous tracez devient une vignette jointe au composeur, et il part avec votre prochaine demande. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4"/></svg> | `Cadre` | `Afficher ou masquer le cadre iPhone sur les écrans mobiles`. **Désactivé quand le projet n’a aucun écran mobile** — et la préférence n’est pas effacée pour autant, car elle vit dans une clé unique partagée par tous les projets. Désactiver le contrôle plutôt que remettre le réglage à zéro, c’est ce qui garde vos autres projets encadrés. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Système` | `Système de design en direct — vos tokens DESIGN.md, et de quoi les recolorer`. Ferme `Audit`, ou le mode `Lier`, si l’un des deux était ouvert. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3Z"/></svg> | `Audit` | `Évaluer le SEO et l’accessibilité`. Ferme `Système`, ou le mode `Lier`, si l’un des deux était ouvert — les trois veulent la même place. **Ouvrir le panneau n’évalue rien.** | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/></svg> | `Validation` | `Envoyer le projet à un client pour qu’il commente, approuve ou demande des modifications`. Ouvre le panneau Validation, à la même place ; le libellé porte le nombre de nouveaux retours, `Validation (2)`. Voir [Envoyer un projet en validation](review.md). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h7v16H3zM13 4h8v8h-8zM13 15h8v5h-8z"/></svg> | `Campagne` | `Un brief, plusieurs créations cohérentes : affiche, flyer, post, story… Changez une date, mettez à jour celles qui la disent`. Ouvre le panneau Campagne, à la même place. Voir [Campagne](campaign.md). | une génération par création |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4.5h4.5M12 8v4.5l3 2"/></svg> | `Versions` | `Enregistrer, comparer et restaurer des versions du projet ; essayer une autre direction sur une branche`. Ouvre le panneau Versions, à la même place que `Système` et `Audit`. Voir [Versions et branches](versions.md). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12v12H3zM15 10l6-4v12l-6-4z"/></svg> | `Motion Ultra` | `Monter une vidéo à partir des images de la médiathèque`. Ouvre le panneau Motion Ultra — voir plus bas. | libre à l’ouverture |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> | `Démo` | `Lancer le prototype — suit les liens que vous avez posés`. Démarre sur l’écran sélectionné, ou sur le premier si rien ne l’est. Voir [Le mode démo](#le-mode-demo) plus bas. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Exporter` | `Exporter un projet Vite + React + Tailwind prêt à lancer`. Ouvre un menu de trois piles. | libre |

Le séparateur tombe avant `Démo`. Les deux derniers sont les deux façons de faire
**sortir** quelque chose d’un projet : une démo d’écrans qui existent déjà, une
archive de code qui existe déjà. `Motion Ultra` est de l’autre côté, avec les modes et
les panneaux, parce qu’il fait l’opération inverse — il fabrique ce qui n’existait
pas il y a une minute, à partir de la médiathèque, et il ouvre un panneau
exactement comme `Système` et `Audit`. À côté d’`Exporter`, il se lisait comme un
quatrième format de sortie, ce qu’il n’est justement pas.

Il reste **délibérément absent du menu contextuel d’un écran**. Le montage est
fait depuis la médiathèque ; il ne lit aucun écran et ne peut pas en être tiré.
L’accrocher à un écran promettrait une relation que le pipeline n’honore pas, et
la première chose que fait le panneau — demander quelles images utiliser — la
contredirait.

---

## Le canevas

### La barre de zoom

En bas à gauche du canevas à partir de `md`, où le composeur est une colonne et
ne couvre plus ce coin ; sous `md`, elle remonte en haut et se glisse sous la
barre d’outils flottante. Question de géométrie, pas de goût — c’était le
raisonnement quand le composeur flottait à toutes les largeurs : la
barre est calée sur la marge gauche et le composeur est un bloc de 672 px
centré, si bien que sept contrôles ne le dégagent qu’au-delà de 1200 px de
fenêtre environ. Plus étroit, le coin inférieur gauche passe derrière le
composeur, qui est opaque — et c’est ainsi que le seul contrôle de zoom du
produit était devenu invisible sur un portable.

:::hotspots src=../assets/ui/fr/zoombar.webp alt="La barre de zoom"
- 7.6,50 **Dézoomer**: Autour du centre de la vue. `Ctrl/⌘ + molette` fait de même.
- 33.3,50 **Zoomer**: Autour du centre de la vue.
- 48.3,50 **Tout afficher**: Cadre tous les écrans, et continue tant que vous ne bougez pas la vue.
- 59.3,50 **Dernier écran**: Cadre l’écran le plus récent.
- 70.3,50 **Réorganiser**: Range le plateau selon la taille réelle de chaque écran.
- 81.3,50 **Câbles**: Montre ou masque les câbles entre les écrans hors du mode liens.
:::

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3M8 11h6"/></svg> | `Dézoomer` | Recule autour du centre de la fenêtre. | libre |
| | `100%` | L’échelle courante. Ce n’est pas un contrôle. | — |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3M11 8v6M8 11h6"/></svg> | `Zoomer` | Avance autour du centre de la fenêtre. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> | `Tout afficher` | Cadre tous les écrans, et **continue** de le faire à mesure qu’il s’en ajoute, jusqu’à ce que vous bougiez la vue vous-même. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM12 2v3M12 19v3M2 12h3M19 12h3M13.4 12a1.4 1.4 0 1 0-2.8 0a1.4 1.4 0 1 0 2.8 0"/></svg> | `Zoomer sur le dernier écran` | Cadre l’écran le plus récent. Désactivé quand il n’y en a pas. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg> | `Réorganiser` | Range le plateau en respectant la taille réelle de chaque écran — un écran mobile n’obtient pas une case de bureau — puis cadre le résultat. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18c6 0 4-12 10-12"/></svg> | `Afficher les câbles entre les écrans` / `Masquer les câbles entre les écrans` | La carte du prototype, hors du mode liens — voir plus bas. Retenu par le navigateur. En mode liens, les câbles sont toujours dessinés. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg> | `Vision` | Montre le canevas tel que le voit une personne protanope, deutéranope, tritanope ou achromate, ou avec une vision floue. Un filtre posé sur les frames de l’extérieur : les écrans, leurs vignettes et tous les exports sont inchangés, et rien n’est reconstruit. Retenu par le navigateur ; à partir de `md` seulement. | libre |

### Ce que fait la souris

L’indication en haut à droite le dit, et change avec le mode. Écrit une fois
pour toutes :

- **Glisser sur le vide** — sélection au lasso. Avec un modificateur, elle
  s’ajoute à la précédente.
- **Espace, ou glisser au clic-molette** — déplacer la vue.
- **Molette** — déplace la vue. **Ctrl ou ⌘ + molette** — zoome. Un pincement de
  trackpad arrive sous la seconde forme, et c’est pour cela qu’il zoome.
- **Double-clic sur un écran** — cet écran-là devient interactif, et le dit avec
  une pastille `Interactif — clic dehors pour sortir`. Ce n’est pas la même
  chose que le bouton `Interagir` de la barre d’outils, qui le fait pour tous.
- **Clic droit sur un écran** — le menu contextuel.

Quand un écran est ajouté — une génération, ou **Dupliquer** — la vue glisse
jusqu’à lui en un tiers de seconde environ, pour que le nouveau cadre soit
visible pendant qu’il s’écrit. Un clic, la molette ou un bouton de zoom arrête
le mouvement là où il est ; avec les animations réduites, la vue y saute
directement.

### En mode `Modifier`

Un clic sur un élément ouvre la carte `Élément` (voir [Les modales](#les-modales)).
Trois gestes n’appellent jamais de modèle : chacun réécrit le code de l’écran,
s’applique aussitôt, et `Revenir à la version précédente` le défait.

- **Maj ou Ctrl + clic** constitue une sélection, et une barre en haut propose
  `Modifier ensemble`, `Supprimer` et `Annuler`. `Supprimer` — ou la touche
  Suppr — retire les éléments du code. Un élément qu’une liste dessine plusieurs
  fois demande d’abord : celui-ci seulement, ou tous.
- **Appuyez sur un élément et faites-le glisser** pour le déplacer parmi ses
  voisins. Une ligne fuchsia montre où il atterrira ; l’appui doit parcourir
  quelques pixels, si bien qu’un simple clic sélectionne toujours. Au-dessus
  d’une case vide d’une grille CSS, c’est la case qui s’allume, et l’élément y
  est placé par ses classes `col-start-*` et `row-start-*`. **Échap** annule le
  glissement. Un appui dans l’élément sélectionné déplace cet élément ;
  ailleurs, l’élément sous le curseur — ou son plus proche conteneur qui a des
  voisins, puisqu’un enfant unique n’a nulle part où aller.
- **Alt + flèches**, avec un seul élément sélectionné, le déplace d’un voisin
  en arrière ou en avant. La sélection le suit : on peut appuyer de nouveau.

Ce que Mocky ne déplace pas tout seul, en disant pourquoi : un élément hors de
son propre bloc, une entrée d’une liste que le code calcule, ce qu’une liste ou
un composant réutilisé dessine plusieurs fois (il bougerait partout à la fois),
et une case de grille pour un élément dont le code calcule les classes. Décrivez
ces cas au modèle dans la carte `Élément`.

**Verrouiller un élément.** `Verrouiller`, dans la carte `Élément`, protège un
logo, une photo ou un bloc entier des retouches du modèle : une modification,
une réparation, un polissage, une correction d’accessibilité et un ajustement à
la page le laissent exactement tel qu’il était. Mocky vérifie après chaque
retouche au lieu de faire confiance au modèle : un élément verrouillé que la
retouche a changé est remis tel quel (l’avis le dit), et une retouche qui en
supprime un est refusée. Ce qui est gardé, c’est l’élément lui-même — son
contenu, ses propres classes et ce qu’il contient ; sa place sur la page dépend
aussi du bloc qui l’entoure, qu’une retouche peut encore changer. Un élément
verrouillé s’ouvre sur `Déverrouiller`. `Régénérer` repart de zéro et ne garde
aucun verrou. Le verrou est un attribut dans le code (`data-mocky-lock`) : il
suit l’écran dans une copie, une version ou un modèle.

**Blocs.** La ligne `Bloc réutilisable` de la carte `Élément` enregistre
l’élément cliqué comme bloc (`Enregistrer comme bloc`) ou place un bloc
enregistré juste après lui (`Insérer un bloc ici`). Sur un exemplaire de bloc,
elle dit lequel et propose `Enregistrer dans le bloc`, et
`Mettre à jour cet exemplaire` quand la bibliothèque en a une version plus
récente. Voir [Blocs réutilisables](templates.md#blocs-reutilisables).

### Les câbles entre les écrans

Chaque lien est dessiné comme un **[[câble|cable]]**, à la manière d’une carte mentale : il
part de l’élément sur lequel il a été posé et arrive sur le bord de l’écran qu’il
ouvre, avec le texte de l’élément écrit le long du câble.

- **Hors du mode liens**, les câbles sont une carte : pâles, derrière les cadres,
  sourds au pointeur, pour ne jamais voler un clic à un écran. Le bouton
  `Afficher les câbles entre les écrans` / `Masquer les câbles entre les écrans`
  de la barre de zoom allume et éteint cette carte.
- **En mode liens**, ils passent devant et deviennent des contrôles. Choisissez un
  élément dans un écran et un câble suit le pointeur ; l’écran survolé s’allume,
  et un clic — ou le relâchement, si vous avez glissé — le branche. `Choisir dans
  la liste` mène au même choix au clavier, et Échap ou un clic dans le vide
  annule.
- **Un câble existant** peut être sélectionné, supprimé (`Supprimer le lien
  (touche Suppr.)`) ou rebranché : glissez la prise de son extrémité sur un autre
  écran.

Les câbles contournent les cadres au lieu de les traverser, et ceux qui partent
d’un même écran s’écartent en éventail au lieu de s’empiler.

---

## Le cadre d’un écran sélectionné

Sélectionnez exactement un écran et ses outils apparaissent dans la barre du
haut de l’application, après les modes de la toile. Sélectionnez-en deux et ils
disparaissent — chaque action du groupe ne concerne qu’un écran. Le cadre
lui-même ne porte plus que son nom, ses pastilles et, tant qu’il est
sélectionné, une pastille `Télécharger` au-dessus.

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| | Le nom de l’écran | Affiché en tête du groupe, à partir de `xl` (1280 px). | — |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/></svg> | `Modifier par message` | Place le curseur dans le composeur : ce que vous tapez ensuite est une modification de cet écran. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> | `Peaufiner (détecter et corriger)` | La passe de qualité. Voir [Passe de qualité](quality.md). | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg> | `Régénérer une variante` | Le même prompt une nouvelle fois, pour un autre design. | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4"/></svg> | `Notes sur cet écran` / `Notes (N)` | Ouvre les notes privées de l’écran. Voir `Notes` dans le menu contextuel ci-dessous. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> | `Cet écran s’anime — cliquez pour le figer` / `Cet écran est figé — cliquez pour le réanimer` | Lance ou fige le mouvement déjà présent dans le code de cet écran. Pas sur un document : une page ne bouge pas. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Supprimer l’écran` | Une confirmation. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> | `Toutes les actions de l’écran` | Le même menu contextuel que le clic droit, sous le bouton. | libre |

Au-dessus du cadre :

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Télécharger` | Un document : toujours là, sélectionné ou non, et ouvre `Télécharger le document`. Un écran web : seulement tant qu’il est sélectionné, et ouvre un menu court — `Exporter en image PNG (page entière)`, `Exporter en PowerPoint`, `Télécharger le .tsx`. Télécharger reste à côté de ce qu’on télécharge. | libre |
| | Le nom | **Double-cliquez-le pour renommer** l’écran sur place (`Double-cliquez pour renommer`). Le `Renommer` du menu fait de même par une invite. | libre |

La demande qui a créé l’écran n’est plus un bouton de son étiquette : c’est
`Voir la demande qui a créé cet écran`, dans le menu contextuel.

Tirez l’une des huit poignées pour redimensionner ; la taille en pixels
s’affiche sous le cadre tant qu’il est sélectionné.

### Les pastilles

Elles se posent à côté du nom, et trois d’entre elles restent visibles même quand
l’écran n’est pas sélectionné — un écran qui se comporte autrement que les
autres doit le dire sans qu’on ait à le cliquer.

| | Pastille | Ce qu’elle veut dire |
|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3-1-6Z"/></svg> | (épingle, avant le nom) | `Écran de référence pour la mise en page des nouveaux écrans`. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> | `Figé` | Cet écran ne s’anime jamais, quoi que dise le composeur. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4"/></svg> | (un nombre) | Cet écran porte ce nombre de notes. Affiché sélectionné ou non — une note qu’on ne voit qu’après avoir cliqué l’écran est une note qu’on ne pensera pas à chercher. Un clic les ouvre. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V13m-9 0a1.5 1.5 0 0 0-3 0v2a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-4"/></svg> | `Interactif — clic dehors pour sortir` | C’est celui-ci que vous avez double-cliqué. |

### Les cartes à côté du cadre

Quand un écran a été fabriqué avec une image Muse, cette image se range dans la
grille à droite du cadre — hors de ses limites, pour ne jamais recouvrir le
design. En dessous d’un certain zoom elle n’est pas dessinée du tout, au motif
qu’une carte illisible qui balaie ses voisines vaut moins que pas de carte.

La pastille sous l’image nomme son **rôle**, c’est-à-dire la chose qu’on ne peut
pas deviner en la regardant :

- `Insérée` — l’image est dans l’écran, comme une vraie `<img>`. Quand Muse a
  aussi peint sa propre planche d’inspiration pour ce passage, la carte montre
  l’image de la page : la planche n’a fait qu’être regardée.
- `Inspiration` — l’image n’est **pas** dans l’écran. Elle a été montrée au
  modèle comme référence de direction artistique : palette, lumière,
  composition. C’est ce que montre la carte quand la page elle-même n’a reçu
  aucune image — la planche de Muse, ou une image de la bibliothèque cochée
  `Inspiration` seulement.
- `Insérée + réf.` — les deux : une image de la bibliothèque cochée
  `Dans le projet` **et** `Inspiration`, regardée et insérée.
- `Image Muse` — le rôle n’a jamais été noté. Ce n’est pas un quatrième rôle :
  c’est ce qu’affiche un écran généré avant que la distinction existe, plutôt
  que de deviner.
- `Motion Ultra · N images` — l’écran a été construit par Motion Ultra, et la
  carte montre la première image de sa série. S’il y en a plusieurs, des cadres
  s’empilent derrière ; un clic ouvre la visionneuse sur toute la série
  (flèches, ← →, vignettes).

En dessous, le média **attaché** à l’écran, quand il y en a un — un montage
exporté, ou une séquence de défilement. Attaché, et non *utilisé* : rien de tout
cela n’est dans le code de l’écran, et c’est exactement la distinction que
`Changer les médias…` tient en deux sections. L’image fixe est dessinée par le
navigateur à partir du fichier lui-même, parce qu’aucune affiche n’est découpée
pour un montage — cela demanderait ffmpeg, la seule dépendance que Motion Ultra n’a
délibérément pas. Un clic lit le montage ; une séquence s’ouvre dans `Média`, où
vit déjà le lecteur image par image.

Un média que la médiathèque a perdu garde sa carte, et la carte **le dit** :
`Média introuvable`, et l’infobulle précise qu’il reste attaché tant qu’on ne le
détache pas. Cet état s’obtient par l’échec de chargement du fichier — une
suppression, ou un hash qui appartient à un autre compte — et il existe parce
que l’alternative était un rectangle noir sous la légende habituelle, ce que
dessine aussi un montage qui commence sur une image noire.

Le système de design dont l’écran est issu n’est **plus** une carte à côté du
cadre. Il l’a été — une carte DESIGN.md sous chaque cadre — pendant que le
panneau Style restait vide chaque fois que le projet n’avait pas de direction à
lui, c’est-à-dire exactement quand ces cartes étaient la seule réponse. Il vit
désormais dans le panneau Style, pour l’écran sélectionné : voir
[Système](#systeme).

`Voir en grand`, dans le bloc `Écran sélectionné` de ce panneau, ouvre en grand
le design qu’un écran a enregistré, où `Reprendre ce design` voisine avec
`Enregistrer sous…`. La fenêtre s’ouvre sur **Aperçu web** : une fausse page web — un cadre de
navigateur, un en-tête, une accroche, trois cartes, un formulaire, un pied de
page — peinte avec les couleurs que le document résout et composée dans les
polices qu’il déclare. Le titre est le concept du document quand il en a un, les
cartes sont ses premières règles de mise en page, et sous la page une légende
liste chaque rôle de couleur avec son hexadécimal, marqué *déduite* quand le
document ne l’indiquait pas et que Mocky l’a complété. Une police ne s’affiche
que si elle est installée sur votre machine (Mocky ne charge aucune police web) ;
la légende nomme celle que le document demande. **Fiche technique** bascule sur
la fiche numérotée, où le document se modifie et s’enregistre — un système de
design se juge aussi sur ses mots, pas seulement sur l’allure d’une page.

---

## Le menu contextuel d’un écran

Clic droit sur un écran, ou <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> `Toutes les actions de l’écran` au bout des outils de l’écran sélectionné, dans la barre du haut.

Le menu est en trois groupes, séparés par un filet : ce qui **change** l’écran
(modifier, peaufiner, régénérer, médias, cadres, animations, revenir en
arrière), ce qui **sort** avec lui (`Exporter ›`, `Partager`), et le
**rangement** (renommer, dupliquer, notes, versions, format d’affichage,
DESIGN.md, code, la demande qui l’a créé) — puis `Supprimer l’écran`. Une entrée marquée `›` ouvre un
second panneau à côté du menu, au survol, au clic ou avec `→`.

Le menu d’un document, qui s’ouvre sur ses deux entrées propres :

:::hotspots src=../assets/ui/fr/docmenu.webp alt="Le menu contextuel d’un document"
- 50,3.5 **Modifier par message**: Sélectionne le document et place le curseur dans le composeur.
- 50,8.5 **Peaufiner**: Confronte le design à des règles nommées et corrige ce qu’il trouve.
- 50,13.4 **Régénérer une variante**: La même demande à nouveau, pour un autre design.
- 50,43 **Ajuster à la page**: Un document seulement : quand le contenu dépasse d’une page, le mesure et demande au modèle de regagner la place. Gardé seulement s’il tient mieux.
- 50,49.3 **Exporter ›**: `Télécharger…` — PDF à champs remplissables, PowerPoint / Google Slides, ou images PNG — et le `.tsx`.
- 50,54.2 **Partager**: Un lien public temporaire et un QR code.
- 50,70.4 **Notes**: Des notes privées sur cet écran, jamais envoyées à un modèle.
- 50,96.5 **Supprimer l’écran**: Une confirmation, et il disparaît.
:::

| | Entrée | Ce qu’elle fait | Coût |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4V5Z"/></svg> | `Modifier par message` | Sélectionne l’écran et place le curseur dans le composeur : ce que vous tapez ensuite est une modification de cet écran, envoyée avec `Mettre à jour`. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Télécharger…` | Un document seulement : ouvre `Télécharger le document` — PDF à champs remplissables, PowerPoint / Google Slides, images PNG. Voir [Documents](documents.md#telecharger). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> | `Ajuster à la page` | Un document seulement : mesure ce qui dépasse de la page, demande au modèle de le regagner, mesure la réponse et ne la garde que si elle tient mieux, sur le même nombre de pages. Voir [Documents](documents.md#quand-le-contenu-depasse-de-la-page). | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg> | `Régénérer une variante` | Relance la demande d’origine de l’écran pour obtenir un autre résultat. Le code précédent est conservé, donc `Revenir à la version précédente` le défait. | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> | `Peaufiner (détecter et corriger)` | La passe qualité : vérifier, corriger, revérifier. Voir [Passe de qualité](quality.md). | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4"/></svg> | `Renommer` | Une invite du navigateur. Double-cliquer le nom sur le cadre fait de même, sur place. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4.5h4.5M12 8v4.5l3 2"/></svg> | `Versions de cet écran` | Tous les états enregistrés de cet écran — ses propres versions et chaque version du projet qui le contenait — pour les comparer à l’état actuel ou les restaurer. Voir [Versions et branches](versions.md). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 9h11v11H9zM5 15H4V4h11v1"/></svg> | `Dupliquer` | Copie l’écran, nommé `{name} (copie)`, posé par la même règle que n’importe quel nouvel écran plutôt que sur l’original. **Les liens ne sont pas copiés** — un doublon arrive inerte, parce qu’une zone cliquable qui pointe là où pointait l’original est un parcours que personne n’a dessiné. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4"/></svg> | `Notes` / `Notes (N)` | Vos notes sur cet écran : ajouter, modifier, supprimer, chacune datée. **Privées : jamais envoyées au modèle** (invariant I9) — pour qu’une remarque oriente la prochaine génération, recopiez-la dans le composeur. `Dupliquer` ne les copie pas. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> | `Partager (QR code)` | Crée un lien public temporaire vers cet écran seul, avec une durée que vous choisissez. C’est un instantané : le modifier ensuite ne changera pas ce que voit la personne. | serveur |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l-6-6 6-6M15 6l6 6-6 6"/></svg> | `Voir le code` | La source générée, en lecture seule. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/></svg> | `Voir la demande qui a créé cet écran` | Ouvre `Demande d’origine`, avec `Copier la demande`. Sur un écran importé ou fabriqué avant que les demandes soient enregistrées, elle dit qu’il n’y en a pas. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3-1-6Z"/></svg> | `Épingler comme référence de mise en page` / `Ne plus utiliser comme référence` | Fait de cet écran la mise en page que les **prochaines** générations imitent. Il ne change pas cet écran-ci. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Exporter en image PNG (page entière)` | Un écran ordinaire seulement : toute la page en une image, à 1,5× sa taille, mise en page à la hauteur de l’écran pour qu’un hero plein écran garde la taille que vous voyez. Voir [Exporter un écran en image ou en diapositives](brand.md#exporter-un-ecran-en-image-ou-en-diapositives). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Exporter en PowerPoint` | Un écran ordinaire seulement : la page découpée en diapositives 16:9 (9:16 pour un téléphone), texte modifiable, une coupe ne traversant jamais un bloc de texte. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Télécharger le .tsx` | Écrit le composant dans un fichier. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg> | `Revenir à la version précédente` | Présent seulement s’il y a une version précédente. Toute réécriture du code en enregistre une — édition, réparation automatique, peaufinage, régénération, ajout d’animations, correction d’audit, et les deux gratuites : le remplacement d’image et la modification de texte immédiate. **Un seul niveau, et il s’efface** : revenir en arrière jette la version stockée, l’entrée disparaît et il n’y a pas de « rétablir ». | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> | `Faire de cet écran mon DESIGN.md` | Lit l’écran et en écrit la direction du projet. Demande confirmation quand une direction existe déjà. | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Modifier DESIGN.md` | L’éditeur pleine page. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `Changer les médias…` | Liste les images réellement présentes dans le code et les remplace, à un endroit ou partout. Sources : la bibliothèque, un import, ou une génération. | libre / image |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M8.5 6h7M18 8.5c0 5-6 4.5-9.5 8"/></svg> | `Visuel…` | Sur un écran qui dessine un [visuel](visuals.md) : change sa famille ou le style de ses cases, ou en fait une copie dans un autre format. Réécrit la source sans appel au modèle ; `Revenir à la version précédente` l’annule. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg> | `Cadres…` | Change la forme, l’image, le cadrage ou l’ombre de chaque image en forme de l’écran, ou met l’une de ses images dans un cadre. Réécrit la source sans appel au modèle ; `Revenir à la version précédente` l’annule. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h8M7 3v2M5 5c0 4 3 7 6 8M10 5c0 4-3 8-7 9M13 21l4-10 4 10M14.5 17.5h5"/></svg> | `Traduire…` | Ajoute une **copie** traduite à droite de l’écran, dans la langue choisie ; l’original ne change pas. Seuls les mots partent au modèle, numérotés, comme des données, et chaque réponse est réécrite à la place de ses mots — la mise en page, les images et le code sont identiques. Une valeur que le code compare (l’état d’un onglet) n’est jamais traduite. Sur un document, la copie signale elle-même ses pages qui débordent, et `Ajuster à la page` est à un clic droit. | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h10M10 12h10M10 18h10M4 5h2v2H4zM4 11h2v2H4zM4 17h2v2H4z"/></svg> | `Remplir…` | Les **champs à remplir** de l’écran : on coche une fois les textes et les images qui changent (un plat, une date, une photo) et on les nomme, puis on remplit une copie à côté de l’écran ou l’écran lui-même. Écrit à sa place, sans modèle. Voir [Écrans à remplir](templates.md#ecrans-a-remplir). | gratuit |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4V3ZM12 7v6M9 10h6"/></svg> | `Insérer un bloc…` | Place un **bloc** enregistré — un en-tête, un bandeau, une carte, un pied de page — à la fin de l’écran, ou sur la dernière page d’un document. Écrit à sa place, sans modèle. Voir [Blocs réutilisables](templates.md#blocs-reutilisables). | gratuit |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4"/></svg> | `Comparer mobile, tablette, bureau…` | Un écran ordinaire seulement : l’ouvre à 390, 820 et 1440 px côte à côte, qui défilent ensemble. Ce qui dépasse à chaque largeur est entouré dans l’aperçu et listé avec son dépassement en pixels. `Corriger pour les trois tailles` demande une seule correction avec des points de rupture, gardée seulement si elle mesure mieux. Voir [La comparaison des tailles](#la-comparaison-des-tailles). | gratuit ; modèle pour la correction |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Supprimer l’écran` | Une confirmation. | libre |

### Les sous-menus

Quatre entrées ouvrent un second panneau au lieu d’agir tout de suite.

**`Animations ›`** réunit deux choses qui se ressemblent et n’ont rien à voir.
`Ajouter des animations` — `Subtiles` · `Modérées` · `Riches` — réécrit le code
pour y mettre du mouvement, en conservant contenu et mise en page : cela coûte du
**modèle**, et se défait. `Lire les animations` — `Oui` · `Non`, l’état courant
coché — décide seulement si le mouvement déjà présent s’exécute. Libre. Les deux
états sont listés, parce que dans un menu, une entrée dont le texte change ne
montre jamais quels sont les autres états. Absent d’un document : une page ne
bouge pas.

**`Exporter ›`** réunit toutes les façons dont l’écran quitte Mocky :
`Télécharger…` pour un document, `Exporter en image PNG (page entière)` et
`Exporter en PowerPoint` pour un écran, `Télécharger le .tsx` et
`Envoyer vers une application…` pour les deux. Libre.

**`Format d’affichage ›`** — `Mobile` · `Tablette` · `Bureau` · hauteur
complète. Redimensionne le cadre et indique aux passes suivantes de quel appareil
il s’agit. Libre : aucun code n’est réécrit. Absent d’un document, dont la taille
est son format de page.

**`DESIGN.md ›`** — `Faire de cet écran mon DESIGN.md` (modèle),
`Modifier DESIGN.md`, et `Épingler comme référence de mise en page`.

---

## Le composeur

La colonne de création à gauche à partir de `md` (voir [l’espace de travail](#lespace-de-travail-dun-projet)) ; en dessous, la barre flottante en bas. C’est le seul contrôle du produit qui change de verbe
selon ce qui est sélectionné.

:::hotspots src=../assets/ui/fr/composer.webp alt="L’atelier de création : format, type d’écran, la demande, les options, Améliorer, Générer, Créer aussi et l’historique récent"
- 11.9,12.2 **Format**: Mobile, Ordinateur ou Tablette pour un écran. Pour un document, les mêmes puces deviennent des formats de page.
- 26.6,17.9 **Type d’écran**: Le genre d’écran ou de document ; sa structure guide la génération. Il reste armé tant que vous ne le retirez pas.
- 49.8,24.5 **La demande**: Décrivez l’écran. `Ctrl/⌘ + Entrée` l’envoie.
- 49.8,38.5 **Nouvelle direction**: Cette demande réécrit la direction artistique du projet. La case se décoche après l’écran.
- 49.8,60.2 **Muse**: Inspiration, direction artistique, vrais textes et images pour le prochain écran.
- 49.8,69.7 **Captures d’un site**: Joignez des captures d’un site existant pour le reproduire ou le refondre. Elles ne sont jamais conservées.
- 21.2,31.7 **Améliorer**: Réécrit vos quelques mots en un brief complet pour le format et le type choisis. `Revenir à votre texte` l’annule.
- 78.8,31.7 **Générer**: Crée l’écran — ou `Mettre à jour` quand des écrans sont sélectionnés.
- 49.8,73.6 **Créer aussi**: Une campagne (un brief, plusieurs formats) ou un film Motion Ultra.
- 49.8,87.6 **Historique récent**: Les derniers écrans créés ; cliquez-en un pour le cadrer sur la toile.
:::

`Type d’écran` ouvre ce menu — un [[type d’écran|screen-type]] pour un écran, ou un [[document|document]] :

:::hotspots src=../assets/ui/fr/types.webp alt="Le menu Type d’écran : documents, réseaux sociaux et écrans"
- 50,1.4 **Ce que fait un type**: Il donne au modèle la structure de ce genre d’écran. Vos mots passent d’abord, et le style reste celui de votre direction.
- 50,7.3 **Documents à imprimer ou exporter**: Flyer, affiche, rapport, documentation, CV, facture ou devis, certificat, menu, carte de visite — des pages fixes. Voir [Documents](documents.md).
- 50,43.9 **Réseaux sociaux**: Des posts Instagram, Facebook et LinkedIn, aux tailles des plateformes.
- 50,57.6 **Écrans**: Tableau de bord, planning, kanban, tableau, page d’accueil, tarifs, produit, paiement, connexion, onboarding, paramètres, messagerie, réservation, article, portfolio.
:::

### Les options sous le champ

Le composeur pose ses questions dans l’ordre où elles viennent : **ce qu’on
fait** (`Format`, `Type d’écran`, un pli — au-dessus du champ), la demande, puis
**comment** on le fait — des options en trois groupes nommés : **Style**
(`Nouvelle direction`, `Trois directions`, `Marque`), **Aides à la génération** (`Schémas`,
`Règles`, `Créatif`, `Muse`, `Parcours`) et **Images** (d’où viennent les nouvelles images,
et `Captures d’un site`). Chaque option est une ligne : son nom, une phrase sur
ce qu’elle fait, et un interrupteur qui dit si elle est active. [Motion Ultra](motion-ultra.md)
n’a pas de ligne : il agit sur chaque nouvel écran d’un compte qui y a droit. Dans
la colonne du projet, les boutons sont juste sous le champ et les options en
dessous, pour que `Générer` soit visible dès l’ouverture de la colonne ; la
colonne défile d’un seul bloc, `Créer aussi` et l’historique après les options. Le premier composeur,
sur un projet vide, est plus large et montre les mêmes options en tuiles égales —
icône et interrupteur, nom, et ce que fait l’option en entier — avec `DESIGN.md`
en premier et `Campagne` à côté du format : deux colonnes sur un téléphone, trois
sur une tablette ou un téléphone déplié, deux rangées à partir de 1024 px.


| | Puce | Ce qu’elle fait | Coût |
|---|---|---|---|
| | `Modèle` | Le modèle qui écrit vos écrans, parmi ceux qu’un administrateur vous propose ; `Par défaut` est celui de l’instance. Il vaut aussi pour les modifications et les corrections, sur tous vos appareils. Dans un projet, c’est la première option ; sur le premier composeur, un bouton à côté de `Générer`. Absent quand rien n’est proposé, au forfait gratuit, ou avec votre propre clé. Voir [Modèles au choix](admin-dashboard.md#les-modeles-au-choix). | libre |
| | `Nouvelle direction` | Ce prompt-ci écrira la direction artistique du projet, que tous les écrans suivants suivront. **La case se décoche toute seule après la génération.** Cachée pendant une édition — une édition retravaille ce qu’une direction a produit, et laisser une case réécrire cette direction reviendrait à réattribuer tous les autres écrans du projet. Pour changer de direction depuis un écran sélectionné, dites-le dans la demande (voir [le champ](#le-champ-et-ses-deux-boutons)). | libre (arme la génération suivante) |
| | `Trois directions` | Ouvre trois directions artistiques pour la demande, de trois écoles, côte à côte ; celle que vous choisissez devient la direction du projet. Rien n’est généré avant votre choix. Aussi une tuile sur un projet vide. Voir [Trois directions au choix](muse/overview.md#trois-directions-au-choix). | un appel au modèle |
| | `Schémas` | Avant de générer l’écran, une fenêtre propose des dessins pour la demande et vous choisissez : les dessins travaillés d’abord — schéma jouable, figure technique, carte pop-up, plan de quartier — puis les schémas du catalogue. Ce qu’elle propose suit la destination de l’écran : des dessins fixes pour un document, des dessins à manipuler pour une page web ; sans type choisi, elle demande `Papier` ou `Web`. Sur tous les types d’écran ; toujours actif pour un Visuel. Pour la session du composeur ; en Auto, le modèle de décision le décide. Voir [Visuels](visuals.md). `Choisir`, sur l’option, ouvre cette fenêtre tout de suite ; le dessin choisi est nommé sur l’option et pris par la prochaine génération. | libre (arme la génération suivante) |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c-6 0-11 4.5-12.5 11L6 20M20 4c0 6-4.5 10.5-11 11.5M20 4 9 15M5 20h6"/></svg> | `Muse` | Inspiration, direction artistique, vraie copie et images. **Activé par défaut** ; le désactiver rend la génération simple, à l’octet près. Ses réglages — liens d’inspiration, vos images, combien d’images créer, la vidéo — sont dans le panneau Muse. Voir [Muse](muse/overview.md). | libre (arme la génération suivante) |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18c6 0 4-12 10-12"/></svg> | `Parcours` | Activé par défaut. Les nouveaux écrans sont des pages d’un **prototype qui fonctionne** : formulaires, connexion simulée, filtres et panier partagé marchent en démo, et les écrans vers lesquels mène un parcours (`account`, `cart`, `confirmation`…) sont **créés automatiquement** après l’écran, trois au plus. Désactivé, un écran est généré seul, comme avant. Masqué pendant une modification. Voir [Des prototypes qui fonctionnent](flows.md). | une génération par écran créé |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h7v16H3zM13 4h8v8h-8zM13 15h8v5h-8z"/></svg> `Campagne` | Sur un projet vide, à côté du format : ouvre le panneau Campagne, qui décline un brief en plusieurs formats. Voir [Campagne](campaign.md). | une génération par création |
| | `Format` | Le gabarit du prochain écran. Affiché seulement en création, pas en édition. Avec un type de document, les mêmes puces deviennent des **formats de page** (A4, A3, US Letter, 16:9, ou les tailles des réseaux). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg> | `Type d’écran` | Le genre du prochain écran — tableau de bord, planning, kanban, page d’accueil, tarifs… — ou, sous `Documents à imprimer ou exporter` et `Réseaux sociaux`, le genre de document. La structure du type guide la génération ; vos mots l’emportent toujours. **Il reste armé**, et un projet s’ouvre sur le type de son dernier écran ; la croix à côté le retire. Ignoré en `Reproduire`. | libre (arme la prochaine génération) |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Image` · `Sans image` / `Générée` / `Photo libre` | Un document seulement : s’il porte une image, et d’où elle vient. `Sans image` compose avec des formes et des couleurs. Retenu par le navigateur. | Générée : le prix du modèle d’image |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Images` · `IA` / `Libres` / `Aucune` | D'où viennent les nouvelles images d'un nouvel écran : générées par le modèle d'image, vraies photos libres de droits de Pexels et Pixabay trouvées d'après le sujet de chaque image, ou nulle part. **Aucune** ne crée aucune nouvelle image en dehors de Motion Ultra (elle n'est pas proposée quand Motion Ultra est actif, dont la série est les images) ; avec Muse, les images déjà présentes dans le projet prennent alors les places que son dossier prévoyait pour des images. Quel que soit le choix, un nouvel écran se voit proposer les images que les autres écrans du projet montrent déjà, avec la consigne de les réutiliser sauf si votre demande dit le contraire. Affiché quand Muse ou Motion Ultra est actif ou que des captures sont jointes, avec seulement les choix que votre compte a : pas d'**IA** au forfait gratuit ni pour un compte écarté dans Admin → Images → Images générées par IA, pas de **Libres** sans clé Pexels ou Pixabay ouverte à votre compte. Mémorisé par le navigateur. | IA : le prix du modèle d'image · Libres et Aucune : rien |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg> | `Muse` · `Afficher` / `Masquer` | Plie et déplie le panneau Muse et son dossier. Affiché seulement quand Muse est actif et que vous créez ; sur un téléphone, il fait partie des `Options`. Toujours replié à l’ouverture d’un projet sur un appareil tactile — téléphone ou tablette —, quel que soit le dernier choix ; sur un ordinateur, il reste comme vous l’avez laissé. | libre |

Au-dessus se posent les rangées passagères : les vignettes d’annotation
numérotées, chacune avec un bouton de retrait visible au repos plutôt qu’au
survol — le survol n’existe pas sur un téléphone, et un contrôle qui n’apparaît
qu’au survol n’y est pas difficile à trouver, il est inatteignable. Et, quand
des écrans sont sélectionnés, une puce par écran avec `Retirer de la sélection`,
plus `tout désélectionner`.

### Le champ et ses deux boutons

Les boutons ont leur propre rangée, pour que le champ garde toute la largeur :
`Améliorer` à gauche, `Générer` (ou `Mettre à jour`) à droite.

| Contrôle | Ce qu’il fait | Coût |
|---|---|---|
| Le champ de saisie | `Décrivez un écran à ajouter à ce projet…` quand rien n’est sélectionné ; `Décrivez le changement à appliquer à l’écran sélectionné…` quand quelque chose l’est. Deux lignes à vide, il grandit avec ce que vous écrivez jusqu’à neuf environ, puis défile. **Ctrl/⌘ + Entrée** envoie. | — |
| `Générer` | Crée un nouvel écran. | modèle |
| `Mettre à jour ({count})` | Le même bouton, quand des écrans sont sélectionnés : il modifie ces écrans au lieu d’en créer un. | modèle |
| `Annuler` | Apparaît pendant le travail — dans le premier composeur d’un projet vide aussi — et pendant la fabrication du film d’une page déjà écrite. Annule le passage **et coupe ses appels au modèle chez le fournisseur** : plus rien n’y est dépensé ([F6](architecture/invariants.md#serie-f-le-forfait-gratuit)). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Améliorer` | `Améliorer le prompt` — réécrit ce que vous avez tapé en un brief complet (sections, contenu réaliste, états), pour le format et le type choisis. Il sait ce que le passage va faire et ce que Mocky sait dessiner : un document est décrit comme un document (les faits tels que donnés, pas d’états d’application), Muse garde les textes et les images, les schémas, Motion Ultra et le Parcours sont pris en compte quand ils sont actifs, comme la source des images, la marque, les règles et — en Auto — les options [qu’Auto choisit](decision-model.md#améliorer-en-auto), et rien n’est demandé que Mocky ne sait pas faire (du son, une carte en direct, un vrai back-end). Le texte s’écrit dans le champ ; `Arrêter` garde ce que vous aviez. Indisponible avec des captures de site, qui sont le brief. | modèle |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg> `Revenir à votre texte` | Apparaît après une amélioration : remet vos propres mots. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Site ou document` — `Joindre un site ou un document existant` : voir ci-dessous. Les captures arrivent aussi en les **collant** dans le champ ou en les **déposant** n’importe où sur la barre. | libre |

Sur un téléphone (un pointeur grossier), trois choses diffèrent. Le premier
composeur, sur un projet vide, a un champ plus haut, et **rien n’y place le
curseur à l’arrivée** — ni dans la recherche de la bibliothèque : le clavier
couvrirait justement ce que la page vient montrer. Et changer une option — une
tuile, la source des `Images`, une case
du panneau Muse — donne une courte vibration, pour qu’un appui qui a changé
quelque chose se sente autant qu’il se voie. Aucune permission n’est demandée,
et un navigateur sans l’API Vibration reste simplement silencieux.

Ce bouton qui fait deux métiers est la surprise la plus fréquente de Mocky : si
un écran est sélectionné, vous êtes en train de le modifier, et aucun nouvel
écran n’arrivera. `tout désélectionner`, à côté des puces, est la sortie.

**Changer tout le look pendant une modification.** Une modification garde la
direction artistique en vigueur : « passe l’en-tête en sombre » change
l’en-tête, dans la palette du projet. Une demande qui nomme le look entier —
« un thème visuel complètement différent, couleurs comprises », « une nouvelle
direction artistique, noir et jaune », « change the entire style » — est lue
comme telle, avant tout appel au modèle, et ne suit pas le même chemin : le
modèle écrit d’abord une **nouvelle direction artistique** à partir de vos mots
(en quittant la palette et les polices actuelles, ce qui est mesuré et non
supposé), puis **restyle** les écrans sélectionnés sous cette direction —
chaque couleur, police et traitement change, le texte, les sections, les liens
et les interactions restent. Un schéma (`<Visual>`) garde ce qu’il dit — sa famille et son contenu sont remis si le modèle y a touché — et prend la nouvelle palette, les nouveaux coins et la nouvelle police de titre ; un restylage qui en supprimerait un est refusé et l’écran reste tel quel. Cette direction devient celle du projet : les
écrans suivants la suivent, le panneau `Design System` peut remettre
l’ancienne, et les écrans encore peints dans l’ancienne se voient proposer les
nouvelles valeurs. « Applique la direction artistique du projet à cet écran »
restyle un écran sous la direction déjà en vigueur, sans nouveau document. Une
demande sur une seule partie (« change complètement le style du bouton ») reste
une modification ordinaire. Depuis un assistant, `edit_design` fait de même.

### Captures d’un site, ou un document

Joignez jusqu’à quatre captures d’un site qui existe déjà — depuis la barre
flottante, ou depuis la carte d’accueil d’un projet vide — et dites à quoi
elles servent. Le prompt devient facultatif — les captures sont la demande ; une
phrase peut encore préciser quelle page construire ou ce qui compte.

| Choix | Ce que l’écran prend aux captures | Ce qui ne tourne pas |
|---|---|---|
| `Reproduire` | Tout : les mêmes sections dans le même ordre, les textes transcrits mot pour mot dans leur langue, les couleurs en valeurs hex exactes, le caractère de la typographie, les arrondis et les ombres. Les pop-ups et bandeaux posés sur la page sont laissés de côté. | Muse, le planificateur, Motion Ultra et la direction du projet — la capture tient les quatre rôles. Quand le projet n’a pas encore de direction, le site reproduit **le devient**, et la page suivante que vous demandez appartient au même site. |
| `Refonte` | Le contenu seulement : marque, navigation, titres, chiffres, prix, appels à l’action. L’apparence est neuve — la direction du projet, ou celle de Muse si elle est active — et un résultat qu’on pourrait confondre avec la capture a échoué. | Le planificateur et Motion Ultra, dont le métier est d’inventer une structure que le site a déjà. |

Les images d’une capture (photos, illustrations, logos) ne peuvent pas en être
extraites — elles appartiennent au site, et elles ne sont jamais enregistrées. Ce
qu’elles **montrent**, si : la lecture en relève jusqu’à six (section, sujet,
format), et chacune reçoit une remplaçante selon le choix `Images` du composeur —
une photo libre qu’un modèle de vision choisit parmi des vignettes (ou refuse
toutes), ou une image générée. Chacune arrive à la place de l’originale. Celle
pour laquelle rien ne convient, et toute image au-delà de la sixième, reste un
bloc de même taille et de même couleur dominante, et une phrase dit combien. Une
refonte avec Muse actif prend ses images dans le dossier de Muse, pour qu’il
n’y en ait jamais deux jeux. Logos et icônes sont dessinés en SVG ou en texte.

Une capture pleine page est découpée, dans le navigateur, en morceaux proches
de la forme d’un écran, larges de 1 280 px et qui se chevauchent un peu : une
page de 1 440 × 9 000 réduite d’un bloc à la taille d’entrée d’un modèle arrive
large de 250 px, et plus une ligne de texte n’y est lisible. La vignette affiche
`×5` quand c’est arrivé. Huit morceaux en tout par demande.

**Le site lui-même fonctionne aussi** : une page `.html` (avec son CSS et son
JavaScript dedans), ou un `.zip` du dossier du site avec ses feuilles de style,
ses scripts, ses images et ses polices. Mocky l’affiche à 1 440 px de large et
le photographie ; à partir de là c’est une capture comme les autres — même
découpe, mêmes deux intentions. C’est le code de quelqu’un d’autre, donc il ne
tourne jamais à côté de Mocky : ses scripts s’exécutent dans un cadre isolé,
sans accès au stockage ni à la page de Mocky, autorisés à charger des
ressources mais pas à envoyer quoi que ce soit (ni requête, ni formulaire, ni
cadre) ; ce qui est photographié est une copie du résultat, débarrassée de tout
script et de toute adresse extérieure. Une feuille de style chargée depuis un
autre site ne peut pas être relue : une page qui en dépend peut sortir en
partie sans style — joignez-en alors une capture. Le fichier n’est jamais
envoyé ni conservé.

**Un document fonctionne aussi** : une présentation PowerPoint (`.pptx`), un
document Word (`.docx`) ou un PDF, depuis le même bouton — `Site ou document`. Il
devient les images de ses pages — huit au plus : les diapositives d'un deck, les
pages du PDF, le document Word comme une seule feuille découpée en morceaux — et
son **propre texte** voyage avec elles, exact : là où le texte et une image ne
disent pas le même mot ou le même chiffre, le texte l'emporte. Le nouvel écran
est un **document au format du fichier** — diapositives 16:9 pour un deck, A4,
Letter ou A5 lus sur les proportions de la page — quoi que montre le composeur ;
`Le faire dans un autre format` le change ensuite. `Reproduire` le refait
diapositive par diapositive, mot pour mot ; `Refonte` garde chaque titre, chaque
point et chaque chiffre et lui donne un nouveau gabarit. En Auto, le type de
fichier, ses pages et son format sont ce qu'Auto lit pour choisir le type d'une
refonte (un deck en présentation ou en rapport, une page A4 en flyer ou en
affiche). Un document se joint seul. Les images qu'il contient ne sont pas
extraites — mêmes remplacements que pour un site. Un deck ou un fichier Word est
lu dans le navigateur (son XML, rien ne s'exécute) et photographié dans un cadre
où rien ne tourne ; un PDF est dessiné par pdf.js. **Le PDF est la voie fidèle** :
pdf.js le dessine tel que son auteur le voyait, alors que le lecteur d'un `.pptx`
ou d'un `.docx` est celui de Mocky et redessine le texte, les images, les
tableaux, les couleurs, les dégradés et les formes simples — mais pas un
graphique, un SmartArt ou une forme spéciale (un chevron, une étoile), qui
sortent en blocs ou en rectangles. Quand un fichier en contient, le composeur
dit combien et propose de l'exporter en PDF depuis PowerPoint ou Word pour
joindre ce PDF à la place. Un PDF en 16:9 — un deck exporté — est lu en
diapositives. Le fichier n'est jamais envoyé
ni conservé. Les anciens `.ppt` et `.doc` binaires ne sont pas lus : enregistrez-
les d'abord au format récent.

**Les captures ne sont jamais enregistrées.** Elles quittent le navigateur dans
la seule requête qui s’en sert, et nulle part ailleurs — ni envoi, ni
médiathèque, ni synchronisation. Un écran retient qu’il a été fait d’après un
site et dans quel mode : `Régénérer` réutilise les captures pendant la même
session et, après un rechargement, dit qu’il en a de nouveau besoin plutôt que
d’inventer une page à partir de « Reproduis ce site ».

Sur un écran sélectionné, les captures jointes sont de simples références, comme
les annotations : les mots disent ce qu’il faut en reprendre. Un modèle sans
vision est refusé d’emblée, avec une phrase qui le dit.

---

## Les panneaux latéraux

À partir de `md`, ce sont des onglets de l’inspecteur, à droite (voir [l’espace de travail](#lespace-de-travail-dun-projet)) ; en dessous, ils flottent au même endroit, à droite, sous la barre d’outils.

### Liens

S’ouvre avec `Lier`. Liste tous les liens du projet, avec leur nombre.

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| | `Terminé` | `Quitter le mode Lier`. | libre |
| | `Depuis quel écran` | L’écran à lire. Il se choisit **ici** et pas sur le canevas, parce que le mode Lier fait qu’un clic dans un cadre désigne un élément et non le cadre. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> | `Proposer des liens` | Lit l’écran rendu et propose des liens. **Malgré la baguette, aucun modèle n’intervient** : il rapproche le `href` que le modèle a écrit, et les libellés qui reprennent les mots d’un autre écran. Le dialogue de proposition indique laquelle des deux raisons s’applique à chaque ligne, et rien n’est écrit tant que vous n’avez pas validé. | libre |
| | Une ligne de lien | Cliquez pour centrer le canevas dessus. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg> | `Supprimer le lien` | Retire ce lien-là. | libre |

### Système

S’ouvre avec `Style` dans la barre de l’inspecteur (`Système` dans la barre
d’outils sous `md`). Les tokens de couleur de votre DESIGN.md, en palette et en
échantillon rendu. C’est le **seul** endroit où le design s’affiche : aucune
carte à côté d’un cadre ne le répète.

Quand le projet n’a pas encore de direction à lui — Muse désactivé, aucun
DESIGN.md écrit —, le panneau n’est pas vide : il montre le design dont l’écran
sélectionné est issu, sinon celui de l’écran le plus récent, et le dit (`Le
projet n’a pas encore de DESIGN.md : voici celui de l’écran « … »`). Le
recolorer là en fait celui du projet.

**Une modification qui recolore un écran recolore le panneau.** Demandez
« passe les couleurs du rouge au bleu » et les couleurs de la direction que la
modification a déplacées — le rouge et sa teinte foncée, ici — sont réécrites
dans le DESIGN.md avec les bleus qui les ont remplacées, et un message les
énumère (`Primaire #dc2626 → #2563eb`). C’est lu dans le code avant et après,
sans appel au modèle : une couleur ne bouge que si la plupart des endroits qui
l’utilisaient ont changé, si bien que « mets ce bouton en bleu » laisse
l’accent tranquille. Seulement pour les modifications que vous demandez (le
composeur et `Modifier`), jamais pour Polir ni une correction d’accessibilité.
Revenir en arrière marche de la même façon : restaurer une version d’un écran
ou `Revenir à la version précédente` remet dans la direction les couleurs que
ce code utilisait.
Les prochains écrans suivent les nouvelles couleurs ; les écrans déjà là
gardent les leurs.

Avec exactement un écran sélectionné, un bloc `Écran sélectionné · {nom}` se
place au-dessus de la palette, avec ce qu’on peut faire du design de cet écran :

| | Contrôle | Ce qu’il fait | Coût |
|---|---|---|---|
| | `Voir en grand` | Affiché quand l’écran a **enregistré** un design. L’ouvre en grand (plus bas). | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 6L20 5"/></svg> | `Reprendre ce design` | Affiché quand un design a été enregistré **et** qu’il n’est pas celui du projet. Remet la copie enregistrée comme direction du projet, à l’octet près. Aucune relecture, aucun appel au modèle. | libre |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> | `En déduire un DESIGN.md` | Affiché quand rien n’a été enregistré. Demande à un modèle de lire l’écran et d’écrire le système de design qu’il suppose. | modèle |

`Reprendre ce design` et `En déduire un DESIGN.md` ne s’affichent jamais
ensemble — on ne voit que celui qui s’applique, et c’est bien pour cela qu’on
les confond.

| Contrôle | Ce qu’il fait | Coût |
|---|---|---|
| Une pastille de couleur | Sélectionne le token. Le panneau propose alors une palette — les autres couleurs du design, une grille de couleurs par défaut, une couleur personnalisée, et `Pipette` pour prendre une couleur n’importe où à l’écran (un écran, une photo ; Chrome et Edge seulement, `Échap` annule) —, un champ hexadécimal et `Appliquer`. Un double-clic sur une couleur de la palette l’applique tout de suite. La fiche des couleurs de l’éditeur DESIGN.md propose la même palette. | libre |
| `Appliquer` | **Réécrit ce token dans le DESIGN.md.** Toutes les générations suivantes suivent le changement. Les écrans déjà sur le canevas ne bougent que si vous le demandez — voir plus bas. | libre |
| `Modifier` | `Ouvrir l’éditeur complet du DESIGN.md`. | libre |

**Quand la direction bouge, les écrans peuvent suivre.** Quoi qui l’ait fait
bouger — une pastille, l’éditeur du DESIGN.md, `Reprendre ce design`, une
modification qui a recoloré un écran — un avis au-dessus du compositeur compte
les écrans qui peignent encore l’ancienne valeur (`2 écran(s) utilisent encore
l’ancienne valeur : Accent #c6ff3d → #7a5cff`) et propose `Appliquer aux
écrans`. Cela réécrit le code de ces écrans sans appel au modèle : l’hex exact
partout où il est écrit, et une police de titres ou de texte partout où elle
est nommée comme police. Une nuance Tailwind ou un hex seulement proche est
laissé tel quel et compté (`2 couleur(s) proches mais différentes resteront
telles quelles`) : une approximation réécrite en silence serait une décision
que personne n’a prise. Chaque écran garde `Revenir à la version précédente` ;
un écran en cours de travail, ou modifié entre-temps, est sauté et l’avis le
dit. `Ignorer` laisse tout comme avant.

### Audit

S’ouvre avec `Audit`. Un écran à la fois, choisi parmi des vignettes — des
vignettes déjà capturées, jamais prises ici, parce qu’une capture demande une
iframe de même origine et qu’exécuter du code écrit par un modèle sur l’origine
de Mocky n’est pas une chose qu’un panneau doit faire en s’ouvrant.

| Contrôle | Ce qu’il fait | Coût |
|---|---|---|
| Une vignette | Choisit l’écran, et le cadre sur le canevas pour que le rapport parle de quelque chose que vous voyez. | libre |
| `Évaluer` / `Réévaluer` | Applique les règles déterministes à un AST, dans le navigateur. Fonctionne backend éteint. | libre |
| `Analyse approfondie` (case) | Ajoute les questions qu’une règle ne peut pas trancher — le `alt` décrit-il l’image, le titre décrit-il sa section. Décochée par défaut. | modèle, au moment de l’évaluation |
| `Corriger` | Corrige un point. | modèle |
| `Tout corriger` | Corrige tous les points corrigeables. | modèle |

Deux choses que le panneau dit à voix haute plutôt qu’en infobulle.
**`Analyse du code seul`** : la note porte sur le balisage et sur ce que les
classes déclarent, donc un 100 ne veut pas dire « conforme ». Et une ligne de
famille peut afficher `sans objet` ou `non mesuré` au lieu d’un chiffre — un
écran sans formulaire et un écran dont les formulaires sont parfaits produisent
la même liste vide, et un seul des deux a mérité une note.

Les points marqués `Indicatif — non corrigé automatiquement` n’ont pas de bouton
`Corriger`, et c’est voulu : ce sont des appréciations sur lesquelles la passe de
correction n’a pas le droit de dépenser une itération.

Le dernier bloc, `Document exporté`, ne parle pas du tout de l’écran choisi. Il
est calculé une fois pour le projet et répété sous chaque écran, parce qu’un
écran Mocky est un composant : il n’a ni titre, ni langue, ni description, et ces
trois-là n’existent que dans le HTML produit par l’export. Rien n’y porte non
plus de bouton `Corriger` — le défaut, quand il y en a un, est dans le nom du
projet ou dans son nom de produit, pas dans le balisage d’un écran.

---

## Le panneau Motion Ultra

S’ouvre avec `Motion Ultra`. Un film pour un écran. La réponse ordinaire est
**composée** : un modèle bâtit chaque scène à partir d’un catalogue de blocs
typés sur un fond qui peut bouger, et cinq compositions toutes faites restent
accessibles par leur nom — diaporama, bandeau sur capture, format téléphone,
titrage animé, mise en avant produit. **Le rendu tourne sur le worker Remotion,
pas dans ce navigateur** — et ce worker est un service Docker séparé et
facultatif, donc la première chose que fait le panneau est de dire s’il est là.
Pourquoi c’est bâti ainsi est dans [Motion Ultra](video-export.md).

Aucun film n’est fabriqué tout seul. Il y a deux façons d’en obtenir un : le
`Fond vidéo` de Motion Ultra, qui donne à une section de chaque nouvel écran un
film rendu pour elle, et ce panneau, où l’on en monte un à la main, en révise un,
ou en redemande un autre. (L’interrupteur d’animation du composeur, qui
fabriquait un film pour chaque écran quand il était sur « forcées », a disparu :
les animations de page sont toujours actives, et un écran se fige depuis son
propre menu.)

La fonctionnalité s’appelait « Export vidéo » et les fichiers s’appellent encore
ainsi. C’est délibéré, et expliqué sur la page ci-dessus : ce que lit un
utilisateur dit Motion Ultra, ce que cherche un développeur dit `video`.

Un compte pour lequel la fonctionnalité n’est pas activée reçoit une phrase
laconique et rien d’autre : il n’apprend rien de la configuration de l’instance,
ni de ce à quoi ressemble un montage valide.

**Le premier contrôle est `Composition`, et son défaut est `Automatique`.** Six
cartes : automatique, puis les cinq compositions, chacune avec son nom, une
phrase disant ce qu’elle fabrique, une autre disant ce qu’elle *exige*, et ses
propres bornes. La troisième ligne est celle qui décide du choix — « titrage
animé » ne dit pas qu’il n’utilise aucune image, et quelqu’un qui vient de passer
une minute à choisir des photos doit l’apprendre avant de cliquer, pas après.

Automatique est le défaut plutôt qu’une option plus bas dans la page, parce que
c’est la position qui sert le mieux un brief : le modèle lit votre phrase et
prend la composition faite pour elle. Sur automatique il n’y a encore rien à
rendre — la sélection est ce qu’on donne au modèle — donc le bouton de rendu
nomme cette raison au lieu de rester grisé, et c’est la proposition qui décide de
la composition. Le sélecteur se place ensuite sur celle qui est revenue.

**En choisir une à la main change le formulaire en dessous**, et c’est tout
l’intérêt du choix : une composition sans image ne montre aucun sélecteur
d’images mais un bouton `Ajouter un carton` ; une mise en avant produit montre
une accroche, trois champs d’argument et un appel à l’action ; un bandeau sur
capture montre un titre de bandeau et sa position, et aucun mouvement de caméra,
parce qu’un travelling sur une capture fait sortir la moitié de l’interface du
cadre. Changer de composition garde vos images et vos textes — rien n’est jeté,
et un nombre de scènes au-dessus du plafond de la nouvelle composition est
signalé pour que vous retiriez vous-même des lignes.

Il y a **un seul formulaire**, et deux façons de le remplir — derrière un
interrupteur, une seule visible à la fois. Empilées, elles remplissaient à elles
deux une fenêtre de 900 pixels : les scènes, le total et le bouton de rendu
commençaient tous sous la ligne de flottaison d’un panneau que personne n’avait
encore touché. Ce sont des alternatives, pas des étapes, et deux formulaires
ouverts disaient le contraire. La position choisie survit tant que le panneau est
ouvert et n’est pas retenue ensuite : c’est un fait sur le montage du moment.

| Contrôle | Ce qu’il fait | Coût |
|---|---|---|
| `Composition` | Lequel des cinq types de film, ou `Automatique` — le défaut, où le modèle choisit. Choisie à la main, c’est elle qui décide des champs de tout ce qui suit. | libre |
| `Décrivez la vidéo` → `Proposer un montage` | Envoie votre phrase et les images déjà choisies au modèle. Sur `Automatique` il **choisit une composition parmi les cinq** et la remplit ; sur une composition que vous avez choisie, il s’y tient, et une proposition qui en nomme une autre est refusée plutôt que chargée. Dans les deux cas il ne choisit pas les images et n’en ajoute aucune. | modèle |
| `Partir d’une image` → `Générer une image modèle` | Fabrique une image à partir d’un sujet que vous décrivez. Rien ne continue tant que vous n’avez pas choisi `Garder`, `Régénérer` ou `Abandonner`. | image |
| `Ou partir d’une image de la médiathèque` | Le même sélecteur que la liste des scènes. Une image de la médiathèque existe déjà et vous venez de la regarder pour la choisir : elle passe directement aux variantes, sans première confirmation. | libre |
| `Produire {n} variantes` | De deux à six prises de cette image, affichée en petit au-dessus du bouton pour qu’on voie de quoi elles dériveront. Vous cochez ensuite celles qui méritent d’être montées ; ce qui reste décoché reste en attente, définitivement. | image, un appel par variante |
| Une ligne de scène | Les champs de la composition choisie, et d’aucune autre : toujours une durée et une transition, puis un mouvement de caméra et une légende sur un diaporama ou un format téléphone, un bandeau sur une capture, une accroche et une entrée sur un carton de titre, une accroche avec jusqu’à trois arguments et un appel à l’action sur un produit. Monter, descendre, retirer. Sur `Automatique`, une ligne est l’image et sa place dans l’ordre de passage : la composition qui lirait un réglage n’est pas encore décidée. | libre |
| `Sortie` | Format d’image (`16:9`, `9:16`, `1:1`) et conteneur (`mp4`, `webm`). Un format téléphone n’a pas de format à choisir : le `9:16` EST la composition, et le panneau le dit au lieu d’offrir deux valeurs qui feraient refuser le document. | libre |
| `Lancer le rendu` | Met le job en file. Un seul rendu à la fois sur l’instance ; vous pouvez fermer le panneau et le retrouver en le rouvrant. | serveur (des minutes de processeur) |
| `Télécharger la vidéo` | Le fichier terminé. | libre |

**Une proposition est un pré-remplissage, pas un mode.** Ce qui revient est écrit
dans les mêmes contrôles, tous encore actifs, et remplacer un montage que vous
avez réglé à la main demande confirmation. Un aperçu en lecture seule devrait
être pris en entier ou jeté en entier, alors que la première chose que l’on veut
faire d’un ordre de passage proposé, c’est déplacer deux scènes. L’interrupteur
dit quelle assistance est à l’écran ; aucune des deux n’est un état du montage,
et changer de position ne perd rien — une phrase tapée, une image non confirmée
et un appel encore en vol y survivent tous.

Quatre choses que le panneau énonce au lieu de les sous-entendre, parce que
chacune est un fait sur votre instance qui change ce que vous obtenez :

- **D’où viennent les couleurs et les polices.** Elles viennent de la direction
  artistique du projet, elles sont affichées sous les cartes de composition — les
  pastilles et les noms de familles — et il n’y a ici aucun réglage pour les
  changer. Ne rien dire inviterait la lecture inverse, celle d’un réglage de
  couleur qui attendrait plus bas ; il n’y en a pas, et il ne peut pas y en
  avoir, parce que le schéma qu’un document composé doit passer n’a pas de clé de
  thème du tout. Seul ce que la direction *déclare* vraiment voyage : un projet
  dont l’accent a été deviné plutôt qu’écrit n’affiche aucun accent, et la
  composition applique son propre défaut. Sans direction, le panneau le dit.
- **Si les variantes dériveront vraiment de votre image.** Avec un profil d’image
  « Édition » configuré, elles sortent d’un modèle image-vers-image nourri de
  votre propre image ; sans lui, elles naissent du même texte — même sujet, autre
  photographie. La phrase apparaît deux fois : avant le clic, d’après ce que le
  serveur promet, et après coup, d’après ce que la réponse a réellement fait.
- **`{used} s sur {max} s`.** Deux minutes au total, vingt scènes, et le bouton
  nomme la raison pour laquelle il ne partira pas plutôt que de rester grisé.
- **`Dernière scène : cette transition ne joue pas.`** Le champ existe sur toutes
  les scènes parce que le schéma est uniforme. Masquer le contrôle donnerait à
  une ligne une forme différente des autres, sans raison visible, dès qu’on
  réordonne.

Quand un rendu échoue, la bannière est un titre et une marche à suivre, jamais
« l’export a échoué ». Quatre situations arrivent sous la même forme d’erreur et
envoient chercher à quatre endroits différents : le volume est plein (ne
raccourcissez rien — voyez l’administrateur), le worker est injoignable (un
réglage d’instance, pas votre montage), les images ont quitté la médiathèque
(remplacez ces scènes), le rendu ne répond plus (rouvrez le panneau ; il a
peut-être abouti quand même). Une cinquième n’est pas un échec du tout : `Des
images attendent votre confirmation` veut dire que le serveur a refusé une image
que personne n’a regardée, ce qui est toute la raison pour laquelle ce garde vit
sur le serveur et non dans ce panneau.

**Où va le fichier terminé**, et le panneau le dit au lieu de laisser un lien de
téléchargement qui disparaît avec lui : dans `Média`, onglet **`Motion Ultra`** —
rattaché au projet où vous l’avez monté, ou à aucun projet quand vous l’avez
monté depuis la page Média autonome. Cet onglet porte le nom de la
fonctionnalité, pas celui de l’objet, parce que c’est là que le panneau vous
envoie et que les deux doivent se lire pareil. L’objet, lui, est un **montage**,
le mot que ce panneau emploie déjà dans `Proposer un montage` et `Nouveau
montage` ; une séquence de défilement, dans l’onglet `Vidéos`, est une
*séquence*, et appeler les deux « vidéo » est ce qui rendait un export
introuvable au départ.

---

## Le mode démo

`Démo` joue le prototype en plein écran : cliquez les zones liées pour suivre un
parcours, `Retour` et `Recommencer` parcourent l’historique. La barre change aussi
d’écran sans les liens — `Écran précédent`, la liste `Aller à un écran`, `Écran
suivant`, ou ← → — et chaque pas compte comme un lien suivi, donc `Retour`
fonctionne toujours.

Sur un [prototype qui fonctionne](flows.md), les écrans partagent aussi leurs
**données** — l’utilisateur connecté, le panier, les formulaires envoyés —
pendant que vous passez de l’un à l’autre : `Données (N)` les montre,
`Recommencer` les remet à zéro, et la liste `Scénario` commence la démo sur un
écran et des données enregistrés (`+` enregistre l’état actuel).

:::hotspots src=../assets/ui/fr/demo-device.webp alt="Le mode démo : un écran montré dans un ordinateur dessiné au trait"
- 5.6,3.5 **Quitter la démo**: Retour au canevas. `Échap` fait de même.
- 13.9,3.5 **Retour**: L’écran précédent du parcours suivi.
- 22,3.5 **Recommencer**: Retour au premier écran.
- 30.4,3.5 **Appareil**: Le cadre dessiné au trait : un ordinateur, une tablette ou un téléphone selon la taille de l’écran ; une main pour un document imprimé, un fil de téléphone pour un post.
- 45.9,3.5 **Changer d’écran**: Précédent, la liste de tous les écrans, suivant — ou ← →. Chaque pas compte comme un lien suivi.
- 50,47.4 **L’écran**: Vivant et cliquable : les éléments liés mènent à leurs écrans.
- 50,95.3 **Légende**: La taille pour laquelle l’écran a été conçu, et l’appareil qui lui a été donné.
:::

<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4"/></svg> `Appareil` place l’écran dans un dessin au trait de l’endroit où il sera
vu, choisi d’après sa taille — un ordinateur, une tablette ou un smartphone, dans
l’encre de l’interface. Un document a son propre cadre : une page imprimée est
tenue dans une main dessinée, et un post s’affiche sur un téléphone, dans son fil
ou en story plein écran (voir [Documents](documents.md#en-mode-demo)). Une
présentation n’en a pas, donc le bouton y est désactivé. Le choix est retenu par
le navigateur.

---

## Les modales

Tout ce qui s’ouvre par-dessus le canevas. La première est un menu déroulant et
non un dialogue ; elle figure ici parce que c’est là que le choix d’export se
fait réellement.

| Modale | Ouverte par | Ce qu’il faut savoir | Coût |
|---|---|---|---|
| `Projet exécutable (.zip)` | `Exporter` | Trois piles : `Prêt pour shadcn`, `Tailwind seul`, `daisyUI`. L’archive est fabriquée dans le navigateur, et le HTML exporté porte la langue de l’interface — c’est ce qui rend une page française exportée lisible à voix haute. Les fichiers sont à vous, sous la licence de votre choix : Mocky est sous AGPL, mais son [exception de sortie](license.md#output) libère ce qu’il écrit dans un export. | libre |
| `Lien` → `vers quel écran ?` | Un clic sur un élément en mode Lier | Choisit la destination. `Annuler` ne laisse rien derrière. | libre |
| `Élément` | Un clic sur un élément en mode Modifier | Voir ci-dessous — elle réunit trois coûts dans une seule carte. | mixte |
| `Code` | `Voir le code` | Lecture seule. | libre |
| `Télécharger le document` | La pastille `Télécharger` d’un document, ou `Télécharger…` dans son menu | Trois boutons — PDF, `.pptx`, PNG — et un lien `Enregistrer « {file} »` une fois le fichier prêt, parce qu’un navigateur peut bloquer un deuxième téléchargement automatique. Ce qui n’a pas pu être exporté parfaitement est listé dessous. Voir [Documents](documents.md#telecharger). | libre |
| `Partager cet écran` | `Partager (QR code)` | Une durée de `1 heure`, `24 heures` ou `7 jours`, un QR code, et `Révoquer`. | serveur |
| `Médias de « {name} »` | `Changer les médias…` | **Deux sections, jamais une liste.** `Images dans le code de l’écran` : par image, `Remplacer`, ou `Partout ({n})` quand le même fichier apparaît plusieurs fois, ou un emplacement à la fois — cela **réécrit la source**, et `Revenir à la version précédente` l’annule. `Média attaché à l’écran (hors du code)` : un montage ou une séquence à poser sur la carte du canevas, et `Détacher` — cela **ne touche pas au code**. `Importer un fichier` est libre ; `Générer` appelle le fournisseur d’images. `Détourer` retire le fond d’une image et met la copie transparente à sa place. | libre / image |
| `Visuel — {name}` | `Visuel…` | `Décliner dans un autre format` : une copie à côté du visuel, dans une autre de ses tailles. `Proposés pour ce contenu` (la famille dessinée et celles que la génération a proposées), puis `Autres familles` ; une famille qui ne peut pas dessiner ce contenu est grisée avec la raison (`Il faut exactement 4 éléments`, `Chaque élément doit avoir un chiffre`…). `Cases` : `Teintées`, `Pleines`, `Contour`. | libre |
| `Cadres — {name}` | `Cadres…` | `Les cadres de l’écran` : par cadre, `Forme` ouvre les 73 formes par famille et la grille 3 × 3 du `Cadrage`, `Image` le sélecteur d’images, `Ombre` une case à cocher. `Les images à mettre dans un cadre` : chaque `<img>` à l’adresse écrite, et `Mettre dans un cadre`. Un cadre répété dans une liste change pour tous les éléments, et son image, que le code calcule, reste l’affaire du modèle. | libre |
| `Traduire « {name} »` | `Traduire…` | `Langue de la copie` : onze langues qui ne demandent pas d’autre écriture. `Traduire` ferme la fenêtre et lance ; l’avis dit combien de textes ont été traduits et combien sont restés dans la langue d’origine. | modèle |
| `Tailles d’écran — {name}` | `Comparer mobile, tablette, bureau…` | Trois aperçus vivants, animations coupées, avec `Défilement synchronisé`. Chaque colonne dit `Rien ne dépasse` ou `{n} débordement(s)`. | gratuit ; modèle pour la correction |

La carte `Élément`, ouverte en cliquant quelque chose en mode `Modifier`, est le
seul endroit où trois coûts cohabitent dans un même dialogue :

- **`Texte` → `Mettre à jour`** — libre *quand le texte saisi correspond à une
  occurrence unique et littérale* dans la source : c’est alors une substitution
  de chaîne, immédiate. Quand c’est ambigu, l’action bascule sans le dire vers
  une édition par le modèle.
- **Les pastilles de `Recolorer`** — chacune est une édition de cet élément par
  le modèle. Elles se déclenchent d’un seul geste, et c’est justement pour cela
  qu’il faut le signaler : une pastille qui coûte des jetons ressemble
  exactement à une pastille qui n’en coûte pas, et le panneau d’à côté en a
  précisément qui n’en coûtent pas.
- **`Ou décrivez le changement` → `Appliquer`** — une édition ciblée par le
  modèle. **Ctrl/⌘ + Entrée** envoie.

La note en bas de cette carte dit la même chose en une ligne : les changements de
texte s’appliquent aussitôt quand ils sont uniques, les autres passent par le
modèle, tout est réversible depuis le menu de l’écran.

---

## Les contrôles qu’on confond

### Ceci, pas cela

| Ceci | Pas ceci | La différence |
|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V13m-9 0a1.5 1.5 0 0 0-3 0v2a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-4"/></svg> `Interagir` (barre d’outils) | Double-cliquer un écran | Le bouton de la barre rend **tous** les aperçus cliquables d’un coup. Le double-clic n’en rend qu’un, et celui-là porte la pastille `Interactif — clic dehors pour sortir`. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> `Ajouter des animations` (menu contextuel) | `Lire les animations` (menu contextuel) | Le premier **réécrit le code** pour y ajouter du mouvement : appel au modèle, réversible. Le second décide seulement si le mouvement déjà présent s’exécute. Les deux sont dans le sous-menu `Animations ›` du menu, sous deux libellés. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 6L20 5"/></svg> `Reprendre ce design` (panneau Style) | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> `Faire de cet écran mon DESIGN.md` (menu contextuel) | Le premier restaure un document **enregistré**, à l’identique, gratuitement. Le second demande à un modèle de **lire l’écran et d’en écrire un nouveau**. Même intention, mécanique inverse, et un seul des deux coûte quelque chose. |
| `Appliquer` dans le panneau Système | Une pastille de `Recolorer` dans la carte Élément | Le panneau Système réécrit un token du DESIGN.md : libre, et cela ne change que les générations **futures**. La pastille de la carte Élément est une édition de **cet** élément par le modèle, tout de suite, et elle ne touche pas au DESIGN.md. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3-1-6Z"/></svg> `Épingler comme référence de mise en page` | `Reprendre ce design` | L’épingle gouverne la **mise en page** des prochains écrans. `Reprendre ce design` gouverne la **direction artistique**. Un écran peut être l’un, l’autre, les deux ou aucun. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> `Système` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> `Modifier DESIGN.md` | Même icône, deux profondeurs : le panneau montre les tokens et les recolore ; la page est le document lui-même. `Modifier`, dans le panneau, est le pont entre les deux. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg> `Régénérer une variante` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Peaufiner (détecter et corriger)` | Le premier jette l’écran et redemande à partir de la même demande : un autre design. Le second garde le design et corrige des défauts nommés dedans. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3Z"/></svg> Les points de l’`Audit` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> Les points de `Peaufiner (détecter et corriger)` | Deux catalogues, deux notes, deux prompts de correction. L’un porte sur le balisage, l’autre sur le goût. Aucune des deux notes ne s’écrit dans le champ de l’autre. |
| `Générer` | `Mettre à jour ({count})` | Le même bouton. Si un écran est sélectionné, vous modifiez, vous ne créez pas. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> `Ajuster à la page` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Peaufiner (détecter et corriger)` | Les deux réécrivent un document en gardant le design. Le premier répond à un seul problème mesuré — du contenu hors de la page — et ne fait que resserrer ; le second répond à une liste de défauts de design. |
| `Tout cocher` | « sélectionner tous les projets » | Il coche les projets **visibles**. Sous une recherche, c’est le résultat de la recherche. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> `Proposer des liens` | Tout ce qui ressemble à de l’IA | C’est déterministe. Il lit ce qui est déjà dans l’écran rendu ; il ne demande pas à un modèle d’imaginer un parcours. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg> Le bouton de thème | Le thème courant | L’icône dit où vous allez, pas où vous êtes. |

:::quiz
Deux écrans sont sélectionnés, et vous appuyez sur le bouton principal du composeur. Que se passe-t-il ?
- Un nouvel écran est créé à partir de votre demande
- [x] Les deux écrans sélectionnés sont modifiés selon votre demande
- Rien : le bouton est désactivé tant que des écrans sont sélectionnés
> Avec une sélection, le bouton devient `Mettre à jour (2)` et modifie ces écrans. `tout désélectionner`, à côté des puces, vide la sélection pour que la demande suivante crée un écran.
:::

### Les cinq passes de correction

Mocky peut réécrire un écran pour cinq raisons différentes, et les cinq ne
sont pas interchangeables. Les fusionner est la refonte tentante, et elle les
casse toutes.

| | Réparation | `Peaufiner (détecter et corriger)` | `Corriger` / `Tout corriger` | `Ajuster à la page` | `Corriger pour les trois tailles` |
|---|---|---|---|---|---|
| **Où** | Nulle part — aucun bouton | Menu contextuel d’un écran | Le panneau `Audit` | Menu contextuel d’un document | La fenêtre `Tailles d’écran` |
| **Déclencheur** | L’iframe d’aperçu signale une erreur d’affichage ou de compilation | Vous le demandez | Vous le demandez | Vous le demandez | Vous le demandez |
| **Ce qu’on lui dit** | Corrige *seulement* l’erreur, ne restyle rien | Corrige ces points nommés, ne change rien d’autre | Corrige le balisage ; l’écran doit être identique ensuite | Regagne ces pixels mesurés ; même design, mêmes pages |
| **Budget** | 2 tentatives | 2 itérations | 2 itérations | 1 appel par clic, mesuré avant et après | 1 appel par clic, mesuré aux trois largeurs avant et après |
| **Coût** | modèle, automatique | modèle | modèle | modèle | modèle |

Relisez la ligne du milieu : chaque consigne est mortelle pour les autres.

- Un point de qualité **est** un problème de style. Donnez-le à un modèle à qui
  l’on interdit de restyler et il rend l’écran inchangé, en ayant obéi.
- Une correction d’accessibilité qui restyle a **échoué même quand tous les
  points ont disparu**, parce qu’une correction de sémantique est revenue en
  refonte.
- Et une réparation qui se croirait libre de restyler répondrait à une erreur de
  compilation par un nouveau design, ce que personne ne demande en regardant un
  écran cassé.

Ce qu’elles partagent, c’est le transport et les conventions d’écriture — et les
trois premières, la boucle et ses quatre conditions d’arrêt — : un contrôleur
d’annulation, un instantané du code revérifié avant d’écrire, et une version
précédente pour que `Revenir à la version précédente` fonctionne. Cette boucle
est `runPolishLoop`, et elle est générique sur son type de rapport précisément
pour cela : les règles d’arrêt méritent d’être écrites une fois, et les
vérifications qui les alimentent ne sont pas la même vérification. `Ajuster à la
page` mesure le progrès en pixels plutôt qu’en identifiants de règle, et garde
donc son étape unique, comme `Corriger pour les trois tailles`, en pixels à trois
largeurs. Sa consigne est l’inverse de celle de l’ajustement : l’ajustement prend
de la place en hauteur sur une page de taille fixe, celle-ci ajoute des points de
rupture à une page dont la largeur varie, et doit laisser le bureau tel qu’il
était.

### La comparaison des tailles

:::why
Un écran est conçu à une largeur, et le canevas le montre à cette largeur. La
version téléphone se découvre sur le téléphone d’un client.
:::

`Comparer mobile, tablette, bureau…` affiche le même code trois fois, aux
largeurs des préréglages du compositeur (390, 820 et 1440 px), et chaque aperçu
se mesure lui-même :

- **contenu coupé** : un texte, une image ou une commande qui franchit le bord de
  l’écran, ou d’un bloc qui masque ce qui dépasse. Seul le contenu coupé
  **en partie** compte : un élément entièrement au-delà d’un bord y est placé
  exprès (un bandeau défilant, un tiroir fermé).
- **défilement sur le côté** : les blocs qui rendent la page entière plus large
  que l’écran — souvent une décoration qui déborde d’une section qui ne la masque
  pas.

Ne comptent pas : un conteneur fait pour défiler sur le côté (un carrousel), un
texte qui finit par des points de suspension, un libellé pour lecteur d’écran.
Les animations sont coupées dans les trois aperçus, pour qu’un élément qui entre
par le côté ne soit pas mesuré en plein glissement. `Défilement synchronisé`
garde les trois sur la même SECTION plutôt qu’au même pixel, une page de
téléphone étant bien plus haute.

`Corriger pour les trois tailles` envoie la mesure au modèle — par largeur, la
balise de chaque élément, ses classes, son texte et son dépassement en pixels —
et demande une seule correction avec les préfixes responsive de Tailwind, le
bureau inchangé. La réponse s’affiche dans les trois aperçus sous une étiquette
`Proposition` et est mesurée à nouveau ; elle n’est écrite dans l’écran que si
elle déborde moins, à aucune largeur qui ne débordait pas avant. Sinon l’écran
reste tel quel, et la fenêtre dit pourquoi. `Revenir à la version précédente`
annule une correction gardée. Un élément verrouillé, ainsi que les images et le
kit d’un écran Motion Ultra, sont protégés comme dans toute autre passe.

---

## Tout ce qui consomme des jetons

Rien dans Mocky n’appelle un modèle de sa propre initiative. Chaque entrée
ci-dessous est un clic, et la liste est complète.

| Contrôle | Où | Remarque |
|---|---|---|
| `Générer` | Composeur | Avec `Muse` actif — c’est le défaut —, le même clic lance aussi la passe d’inspiration et peut appeler le fournisseur d’images : pour les images de la page et, quand les images sont générées, une fois de plus pour la planche d’inspiration de Muse. Pour un compte qui a [Motion Ultra](motion-ultra.md), il lance aussi un appel de storyboard et fait ×3 ou ×6 images. Les [Créations](creations.md) ajoutent un appel, plus une relecture par chose créée. En `Auto`, et avant un schéma, un appel court choisit les options ou classe les schémas. |
| `Mettre à jour ({count})` | Composeur | Un appel par écran sélectionné. |
| `Améliorer` | Composeur | Un appel qui réécrit votre prompt (en `Auto`, après l’appel court qui choisit les options) ; rien n’est généré tant que vous n’appuyez pas sur `Générer`. |
| `Trois directions` | Composeur | Un appel ; rien n’est généré tant que vous n’avez pas choisi. |
| Réparation | Automatique, après un affichage raté | Le seul appel au modèle non sollicité — et il n’arrive qu’après qu’une génération que vous avez demandée a produit du code qui ne tourne pas. Plafonné à deux tentatives. |
| `Régénérer une variante` | Menu contextuel d’un écran | |
| `Peaufiner (détecter et corriger)` | Menu contextuel d’un écran | La vérification elle-même appelle un modèle pour les règles qu’une expression régulière ne tranche pas, et une fois de plus pour [regarder la page rendue](quality.md#le-regard), puis jusqu’à deux corrections. |
| `Ajouter des animations` — `Subtiles` / `Modérées` / `Riches` | Menu contextuel d’un écran | |
| `Ajuster à la page` | Menu contextuel d’un document | Un appel, et deux rendus hors écran pour mesurer avant et après. |
| `Corriger pour les trois tailles` | Fenêtre `Tailles d’écran` | Un appel ; les mesures avant et après sont faites par les trois aperçus, sans coût. Compte comme une génération dans l’offre gratuite. |
| `Traduire…` | Menu contextuel d’un écran | Un appel pour un écran ordinaire (une longue page part en plusieurs lots) ; compte comme une génération sur l’offre gratuite. |
| `Faire de cet écran mon DESIGN.md` | Menu contextuel d’un écran | |
| `En déduire un DESIGN.md` | Panneau Style, bloc `Écran sélectionné` | |
| `Texte` → `Mettre à jour` | Carte Élément | **Seulement** quand le texte ne correspond pas à une occurrence unique et littérale. Sinon, libre et immédiat. |
| Pastilles de `Recolorer`, hexadécimal → `OK` | Carte Élément | Chaque pastille est une édition par le modèle. |
| `Appliquer` | Carte Élément | |
| `Analyse approfondie` | Panneau Audit | Change ce que coûte `Évaluer`. Décochée par défaut. |
| `Corriger` / `Tout corriger` | Panneau Audit | |
| `Générer` (une image) | `Changer les médias…`, bibliothèque d’images | Appelle le fournisseur d’images, pas le modèle de texte. |
| `Détourer` | `Changer les médias…`, visionneuse de la bibliothèque | Le modèle de détourage, ou le modèle d’images quand il n’y en a pas. |
| `Proposer d’autres schémas` | `Visuel…` | Un appel. |
| `Image` · `Générée` | Composeur, sur un document | Une image du fournisseur d’images pour le prochain document. |
| `Proposer un montage` | Panneau Motion Ultra | Le seul appel au modèle de Motion Ultra. Il choisit une composition et monte les images que vous avez choisies ; il n’en choisit jamais une. |
| `Générer une image modèle`, `Produire {n} variantes` | Panneau Motion Ultra | Le fournisseur d’images, une fois par image. Six variantes, six appels. |
| `Lancer le rendu` | Panneau Motion Ultra | Ni modèle ni fournisseur — mais des minutes de processeur sur le worker de rendu, ce qui en fait le clic le plus cher du produit sur une petite machine. |

Et les absences notables — ce qui a l’air cher et ne l’est pas : `Évaluer` dans
le panneau Audit avec `Analyse approfondie` décochée, `Proposer des liens`,
`Reprendre ce design`, `Exporter`,
`Télécharger le .tsx`, le `Télécharger` d’un document (le PDF, le `.pptx` et les PNG sont tous fabriqués dans votre navigateur), `Dupliquer`, `Réorganiser`, tout le panneau `Système`,
l’ouverture du panneau `Motion Ultra`, `Appliquer aux écrans` après un changement de token, la vue `Vision`, le `.ics` et le `.csv`
d’une campagne, `Envoyer dans Calendy` (images rendues dans votre navigateur, sans modèle), et chacune des bascules de format, de cadre et de
lecture du produit.
