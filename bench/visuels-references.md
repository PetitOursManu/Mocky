# Références pour les schémas — ce qu'on prend à chacune

Choisies le 2026-11-28 pour le chantier « schémas plus nombreux et plus
originaux » (`plans/visuels.md`, section du 28/11). Aucune image n'est copiée
ici : chaque ligne dit **ce qu'on retient**, pas ce qu'on reproduit. Aucun code
ni dessin n'est repris ; chaque mise en page reste écrite dans `snippets/Visual.ts`.

À valider par l'utilisateur : retirer ce qui ne lui parle pas, ajouter ses
propres captures dans `bench/visuels/` (non commitées si elles ne sont pas
libres de droits).

| Référence | Où la voir | Ce qu'on retient |
|---|---|---|
| **Napkin AI** | napkin.ai, galerie publique | Une icône par élément, toujours ; des styles qui changent le TRAIT (croquis, contour épais), pas seulement les couleurs ; le titre du visuel qui dit la conclusion |
| **FT Visual Vocabulary** (Financial Times, chart-doctor) | github.com/Financial-Times/chart-doctor, dossier `visual-vocabulary` | Le classement par INTENTION (écart, corrélation, classement, distribution, évolution, partie d'un tout, ampleur, flux, spatial) : c'est la grille pour trier les nouvelles familles de données et écrire `FAMILY_USE` |
| **Datawrapper** (blog et galerie) | datawrapper.de/blog | Les annotations : une valeur mise en avant, une ligne de repère, la légende posée sur la série plutôt qu'en boîte, le titre-phrase. Graphiques sobres mais éditoriaux |
| **Graphiques de presse** (Reuters Graphics, The Pudding) | graphics.reuters.com, pudding.cool | La hiérarchie : un élément en couleur, le reste en gris ; le grand chiffre annoté ; les small multiples |
| **Isotype** (Otto Neurath, Gerd Arntz, années 1930) | archives et ouvrages publics | Les pictogrammes répétés comme unité de compte, alignés en rangées — la base de `pictogram` à pousser |
| **Affiche suisse / typographie internationale** | ouvrages et archives d'affiches | Le rendu « éditorial » sans boîtes : filets fins, grands numéros, une grille stricte, une seule couleur d'accent |
| **Risographie** (zines, affiches de concert) | travaux d'ateliers riso | Le rendu « riso » : deux ou trois encres en aplat, trame de points, léger décalage de repérage |
| **Plans et blueprints techniques** | dessins d'architecture | Le rendu « blueprint » : fond bleu, trait blanc, grille, cotes, police à chasse fixe |
| **Néo-brutalisme web** (sites de 2023–2026) | galeries de design web | Le rendu « brutal » : contours noirs épais, ombre portée pleine décalée, couleurs franches |

## Ce que la comparaison avec la galerie montre

Relu sur `schemas-mocky.html` (46 familles, sujet « Plein Son ») :

1. **Tout est boîte + texte**, en rendu plat comme en 3D : la 3D extrude les
   mêmes rectangles.
2. **Peu d'icônes** : présentes sur 3 familles sur 46 (étapes, grille de
   cartes, pictogramme), et le jeu ne compte que 76 icônes d'un seul style
   (trait).
3. **Aucun élément mis en vedette** : chiffres clés, barres, colonnes ont le
   même poids ; rien ne dit « regardez ici ».
4. **Les graphiques de données sont ceux d'un tableur** : axes, barres de
   couleurs différentes par catégorie (ce que la presse évite), pas
   d'annotation, titre descriptif (« Le budget ») et non conclusif.
5. Ce qui marche déjà : les routes (`roadmap`, `winding-road`, `switchback`)
   et l'escalier en 3D — les familles qui ont une IMAGE, pas seulement une grille.
