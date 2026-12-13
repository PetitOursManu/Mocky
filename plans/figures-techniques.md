# Figures techniques — feuille de route

Suivi de travail, pas de la documentation (même statut que `visuels.md` et
`plans-de-quartier.md`).

## 13/12/2026 — première tranche

Demande de l'utilisateur : « le style blueprint façon Anatomy ». Anatomy est un
skill tiers (MIT, © 2026 Ryan) : des figures isométriques d'objets réels,
grises sur fond sombre, dans une carte encadrée, manipulables. Sa licence
permettrait d'en reprendre le code ; rien n'en a été repris, parce que son kit
est fait pour un agent qui dessine, regarde le résultat dans un navigateur et
corrige en plusieurs tours — une génération de Mocky est UN appel qui ne voit
jamais ce qu'il a dessiné. Ses règles de métier ont été lues (une fois, par un
sous-agent, en résumé) et réécrites pour ce cas.

Trois décisions prises avec l'utilisateur :

- c'est un NOUVEAU dessin (un objet et ses pièces), pas un rendu de plus pour
  les schémas du catalogue ;
- il **suit la page** : sombre sur une page sombre, traits d'encre sur papier
  sur une page claire — pas le gris sur noir de la référence partout ;
- il se demande **par des mots**, avec une notice si rien n'est dessiné.

Fait :

- `lib/figures.ts` : le vocabulaire (boîte, cylindre, boule, tige ; plaque,
  grille, points, fente, vis sur une face), ses bornes, les mots qui le
  demandent, la consigne de la génération ;
- `snippets/Figure.ts` : `<IsoFigure>` — projection, quatre tons tirés du fond
  et de l'encre de la page, ordre de peinture par tri topologique, mise à
  l'échelle, carte (numéro, titre, consigne, commande, relevé), numéros à plat
  et légende, une commande (glisser, appuyer, tourner) ;
- branché à un nouvel écran, à une modification, à l'export d'un projet, à la
  table impression / web (`both`), au contrôle avant export, au guide MCP ;
- regardé au banc d'essai (`scripts/kit-lab/demos/figure/`) : page sombre,
  A4 papier, sans taille, 390 px, capture figée, geste du curseur, bouton tenu,
  survol de la légende.

## Reste

- **Aucune vraie génération par un modèle n'a été vue.** Les trois démos sont
  écrites à la main. C'est la première chose à essayer, et ce qui décidera de
  la suite : un modèle place-t-il trente volumes au bon endroit en un appel ?
- **Une vérification après génération**, sans modèle : volumes qui se
  traversent, qui flottent, figure sous le plancher de trente volumes — et une
  passe de correction quand il y en a.
- **Le type d'écran « Figure »** dans le composeur, que l'utilisateur a remis à
  la tranche suivante.
- **Les couleurs écrites par Mocky** depuis la direction, comme pour un
  schéma (`setVisualDirection`) : aujourd'hui la figure les lit sur la page.
- Un halo sous la semelle, des chanfreins, des graduations — ce qui fait le
  fini de la référence.
- Les formes que le vocabulaire n'a pas : un profil tourné, un tube creux, une
  boîte aux coins arrondis.
- Le rendu « blueprint » des schémas du catalogue, écarté pour l'instant.
