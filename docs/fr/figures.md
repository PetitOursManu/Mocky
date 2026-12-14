---
description: Demandez la figure technique d’un objet réel : il est dessiné en relief isométrique, fait de petits volumes, dans les tons de la page, avec ses pièces nommées et une commande qui fait bouger celle dont on parle.
badge: Nouveau
source_hash: a852ae7132b6
---

# Figures techniques

Certaines choses s’expliquent mieux en montrant l’objet lui-même : une machine à
levier, un étau d’établi, un bouton-poussoir, un comparateur. Une figure
technique est cet objet dessiné en relief isométrique, construit de nombreux
petits volumes, dans une carte encadrée avec un numéro de figure, un titre et
une légende. À l’écran, le visiteur fait bouger la pièce dont la figure parle et
lit ce qu’elle fait ; sur le papier, la même figure est au repos.

## En demander une

:::why
Un dessin qu’on n’obtient que par un mot que personne n’a donné est un dessin
que personne n’obtient. Les mots sont donc peu nombreux, ils sont listés ici, et
une demande qui en a employé un sans obtenir de figure reçoit une notice.
:::

Dites-le dans la description d’un nouvel écran, sur une page web ou sur un
document :

| Vous écrivez | Vous obtenez |
|---|---|
| « une figure technique de la machine à expresso » | L’objet, sur sa semelle, avec ses pièces nommées |
| « un blueprint de la serrure » | La même chose — *blueprint* suffit |
| « une vue éclatée de… », « un dessin en coupe de… », « un dessin isométrique de… », « l’écorché de… » | La même chose |

En anglais : *technical figure*, *blueprint*, *exploded view*, *cutaway
drawing*, *isometric drawing*. Un « service blueprint » n’en est pas une : c’est
le schéma d’un service.

Une modification fonctionne aussi — « ajoute une figure technique de la pompe ».
Si les mots y étaient et que la page revient sans figure, une notice le dit, avec
ce qu’il faut demander.

## Ce qui est dessiné, et par qui

:::why
Un objet isométrique dessiné à main levée par un modèle rate toujours aux trois
mêmes endroits : chaque pièce a sa propre perspective, la lumière change d’une
pièce à l’autre, et ce qui devrait être caché est dessiné par-dessus. Ces trois
choses sont de l’arithmétique : Mocky les fait ; le modèle garde ce qu’il sait
faire, savoir de quoi l’objet est fait.
:::

Le modèle écrit une liste de **volumes** pris dans un vocabulaire fermé et dit où
chacun se tient :

| Volume | Pour |
|---|---|
| Boîte | Carters, plaques, pieds, boutons. Son dessus peut être en pente (un pupitre, une cale) |
| Cylindre | Debout — colonnes, molettes, tasses, cônes — ou couché : arbres, rouleaux, cadrans |
| Boule | Pommeaux, ampoules, rotules |
| Tige | Câbles, leviers, pieds, tuyaux — une ligne ronde et fine passant par des points |

Sur une face de boîte, il peut dessiner une plaque en retrait, une grille, un
champ de points, une fente, ou les quatre vis qui tiennent une plaque.

Mocky fait le reste : la projection, la lumière, l’ordre dans lequel les volumes
sont peints, la mise à l’échelle de l’objet entier dans sa boîte, et la carte
autour. Aucune image n’est générée ni chargée : la figure est vectorielle, et
reste nette à toute taille.

## Dans les tons de la page

:::why
Une figure toujours grise sur noir, c’est un rectangle noir sur un flyer, et une
cartouche d’encre. Une figure doit avoir l’air dessinée pour la page où elle
est.
:::

Une figure n’a pas de couleurs à elle. Ses quatre tons — le dessus, les deux
côtés, les creux — sont mélangés à partir du fond de la page et de la couleur de
son texte : elle est sombre sur une page sombre, et **traits d’encre sur papier**
sur une page claire. Un seul accent, celui du projet, marque la pièce dont la
figure parle.

## La carte

| Sur la carte | Ce que c’est |
|---|---|
| `fig. 1`, en haut à gauche | Le numéro de la figure |
| Un titre, en haut à droite | Ce qu’est l’objet |
| Une consigne, en bas à gauche | Quoi faire — à l’écran seulement |
| Une commande, en bas au centre | Un curseur, ou un bouton à maintenir — à l’écran seulement |
| Un relevé, en bas à droite | La vraie grandeur que la commande représente : millimètres, bars, ampères |
| Des numéros sur l’objet | Un par pièce nommée, posé à plat au-dessus d’elle |
| Une légende, sous la carte | Chaque pièce numérotée, avec une phrase |

Chaque mot est posé droit. Rien n’est écrit sur une face inclinée.

## À l’écran

Une figure a **une commande**, pour la pièce dont elle parle :

| Commande | Ce qu’elle fait |
|---|---|
| Glisser | Un curseur emmène la pièce le long de sa course ; le relevé suit |
| Appuyer | Un bouton à maintenir : la pièce descend tant qu’il est tenu, et le relevé dit dans lequel de deux états elle est |
| Tourner | Un curseur fait tourner le repère d’un cadran |

Pointer une ligne de la légende allume sa pièce et laisse les autres en retrait.
Le curseur et le bouton fonctionnent au clavier. Sans animation, ou sur un
appareil qui demande moins de mouvement, la pièce saute à sa place au lieu de
glisser.

## Sur le papier

Une figure technique va **à l’impression comme sur le web**
([Impression, web, ou les deux](visuals.md)). Sur un document — un flyer, une
affiche, un rapport — et dans une capture ou un export, elle est dessinée au
repos : pas de commande, pas de consigne, le relevé à sa valeur de repos, et la
légende numérotée, qui est alors toute l’explication. Le
[contrôle avant export](documents.md) le dit avant que le fichier ne le montre.

## Dans un film

Le même dessin existe en film Motion Ultra : une **vue éclatée**, dont les pièces
numérotées s’écartent chacune dans leur sens puis reviennent. Choisissez **Vue
éclatée** dans le panneau Motion Ultra, ou demandez « une vue éclatée du moulin »
dans la consigne d’un film. Deux styles, qui ne vont pas au même endroit : une
**planche** (`plate`, numéros et légende) veut tout le cadre, un **pictogramme**
(`mark`, l’objet seul) se pose à côté d’un titre ou dans un coin — le modèle le
sait avant de placer le dessin. Le film dessine tout le vocabulaire de la page
et y ajoute sa propre finition — ombres, parois dégradées, reflets, vis sur les
plaques nues — et, avec une `key`, la même machine peut remplir le cadre pendant
qu’elle se démonte, puis s’écarter pour laisser la place au texte. Joué sous une page et parcouru au défilement,
`breathe` montre l’objet entier aux deux bouts. Comment il est construit :
[Export vidéo](video-export.md), « Un objet réel, démonté ».

## Limites

- Le modèle ne voit pas ce qu’il dessine. Un objet peut sortir avec une pièce
  trop courte ou mal placée : dites-le dans une modification (« la poignée est
  deux fois plus longue », « la tasse est posée sur le bac »).
- Deux volumes qui se traversent ne peuvent pas être ordonnés : l’un est dessiné
  par-dessus l’autre. Les volumes sont faits pour être posés les uns sur les
  autres ou les uns contre les autres.
- Le vocabulaire est fermé : pas de courbe libre, pas de texte sur une face, pas
  d’image.
- Une commande par figure, et elle déplace une pièce en ligne droite ou fait
  tourner un repère. Une figure n’est pas une simulation.
- Pas d’effets de feu, d’eau ou de lumière : la figure ne consomme aucun
  emplacement 3D et c’est le même dessin dans un export.

## D’où vient l’idée

L’idée — expliquer une chose en dessinant l’objet lui-même, en relief
isométrique, avec de nombreux petits volumes que le lecteur peut faire bouger —
est celle d’[anatomy](https://github.com/wheresryan22/anatomy), un skill de Ryan
publié sous licence MIT. Les figures de Mocky sont écrites pour Mocky : aucun
code de ce projet n’est utilisé.
