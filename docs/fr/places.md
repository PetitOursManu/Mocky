---
description: Demandez le plan d’un vrai quartier : il est dessiné en relief d’après OpenStreetMap — bâtiments, rues, eau et arbres — sur une dalle que le visiteur tourne et fait passer du jour à la nuit.
badge: Nouveau
source_hash: 941170143d69
---

# Plans de quartier

Une page qui dit où se trouve quelque chose — une boutique, une salle, une
école, une location — peut montrer le lieu lui-même : les vraies rues autour de
l’adresse, dessinées en relief, avec les bâtiments à leur hauteur, l’eau, les
parcs et les arbres. Le visiteur tourne le plan par quarts de tour et le fait
passer du jour à la nuit.

Rien n’est inventé. Le plan est lu sur [OpenStreetMap](https://www.openstreetmap.org)
pour l’adresse que vous donnez, et la page en porte une référence, jamais une
copie qu’un modèle pourrait redessiner de travers.

## En demander un

:::why
Une adresse tapée dans une description est envoyée à un service de géocodage.
Mocky ne le fait que lorsque la description dit, en toutes lettres, qu’elle veut
le plan d’un quartier — jamais parce qu’une rue y est mentionnée.
:::

Écrivez la formule, puis le lieu, dans la description d’un nouvel écran :

| Vous écrivez | Le lieu qui est lu |
|---|---|
| `plan de quartier : 12 rue des Lilas, 69003 Lyon` | 12 rue des Lilas, 69003 Lyon |
| `un plan du quartier autour de la Place du Tertre, Paris` | la Place du Tertre, Paris |
| `a neighbourhood map of Gion, Kyoto` | Gion, Kyoto |
| `a relief map around 48.8566, 2.3522` | ce point |

« Plan de quartier », « carte du quartier », « quartier en relief », « plan en
relief », « neighbourhood map », « neighbourhood plan » et « relief map » sont
compris ; le lieu va jusqu’à la fin de sa phrase. Une adresse, un nom de lieu ou
des coordonnées conviennent.

Si le lieu ne peut pas être dessiné — les plans sont désactivés sur cette
instance, l’adresse est introuvable, la carte est occupée — la page est générée
sans lui et une notice dit pourquoi.

## Ce qui vient de la carte, et ce qui est de l’illustration

:::why
Un plan en relief montre une hauteur pour chaque bâtiment, et la carte n’en
donne pas toujours. Une page qui dessine une supposition comme un fait est ce
qu’un plan ne doit pas être : ce qui est mesuré et ce qui est dessiné pour
l’œil sont donc listés à part.
:::

| Vient de la carte | Illustration |
|---|---|
| Le contour de chaque bâtiment, et sa place | Les fenêtres sur les murs |
| Sa hauteur, quand la carte la donne (une hauteur, ou un nombre d’étages) | La hauteur habituelle de son type, quand la carte n’en donne pas — une notice les compte |
| Les rues, chemins, voies ferrées, avec leurs noms et leurs largeurs | La pente du toit d’une petite maison, le clocher d’une église |
| L’eau, les parcs, les bois, le sable | Les arbres plantés dans un bois ou un parc |
| Les arbres que la carte recense un par un | Les ombres, et les fenêtres éclairées la nuit |

La parcelle est un carré de 300 m de côté par défaut. Ce qui dépasse son bord y
est coupé, sauf un bâtiment : il est dessiné entier quand son centre est dedans,
et laissé de côté sinon.

## Sur la page

- **Tournez-le** avec la flèche ronde : quatre côtés, un quart de tour chacun.
- **Jour et nuit** avec le second bouton : la nuit, les fenêtres s’éclairent.
- **Les épingles** marquent ce dont la page parle. La première est à l’adresse
  que vous avez donnée ; les autres sur une rue ou un bâtiment que la carte nomme.
- **Les noms de rue** sont posés à plat sur leur rue, jamais inclinés.
- **Le crédit** « © OpenStreetMap contributors » est dessiné sur chaque plan et
  ne peut pas être retiré : c’est la condition d’usage de la carte.

Le plan prend les couleurs de la page comme une teinte — la ville est peinte
dans une pierre chaude, jamais dans la palette elle-même. Avec les animations,
les bâtiments se lèvent depuis le fond quand le plan arrive à l’écran.

Un plan va **à l’impression comme sur le web**
([Impression, web, ou les deux](visuals.md)). Sur un document — un flyer, une
affiche — et dans une capture, il est dessiné fixe, dans toute la boîte et sans
ses deux boutons : le côté qu’il montre et l’heure du jour sont ceux que la page
lui a donnés.

## L’activer

:::why
Lire une carte, c’est interroger deux services que Mocky ne fait pas tourner,
avec l’adresse que quelqu’un a tapée. C’est une décision de la personne qui
tient l’instance, pas un réglage par défaut.
:::

**Admin → Images → Plans de quartier (OpenStreetMap)**. Désactivé tant que la
case n’est pas cochée.

| Réglage | Ce que c’est |
|---|---|
| Autoriser les plans de quartier | L’interrupteur. Éteint, rien ne quitte le serveur et une demande de plan reçoit une notice |
| Géocodage (Nominatim) | Transforme une adresse en point. Une question par seconde au plus ; une réponse est gardée une journée |
| Carte (Overpass) | Donne ce qui se trouve autour du point. Plusieurs adresses possibles, séparées par un espace : la suivante est essayée quand l’une est occupée. Un quartier déjà lu n’est pas redemandé avant trente jours |

Les deux pointent par défaut vers les serveurs publics d’OpenStreetMap, tenus
par des bénévoles et prévus pour un usage modéré. Pour un usage intensif,
indiquez les adresses de vos propres serveurs. Aucune de ces adresses n’échappe
à la garde réseau du serveur, et aucune redirection n’est suivie.

## Ce que ça coûte

Rien : ni clé, ni appel à un modèle, ni image générée. C’est disponible avec le
forfait gratuit. Un plan pèse 30 à 60 Ko, chargé une fois par page.

## Limites

- Un plan est lu à la génération d’un **nouvel écran**. Le demander dans une
  modification d’un écran existant, ou depuis un assistant, ne lit pas encore la
  carte.
- Un **projet exporté** porte ses plans : les quartiers que ses écrans dessinent
  sont écrits dans le fichier du composant, avec la mention d’OpenStreetMap.
- La parcelle fait de 150 à 600 m de côté et contient au plus 700 bâtiments ;
  dans un centre très dense, les plus petits sont laissés de côté.
- La carte vaut ce que ses contributeurs en ont fait : un village sans bâtiments
  cartographiés donne des rues et pas de maisons.
- Les cours intérieures sont pleines, et les tunnels ne sont pas dessinés.
