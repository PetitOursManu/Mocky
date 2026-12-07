# Cadrage — des schémas plus nombreux et plus originaux

> Document de départ pour une conversation dédiée. Il pose le constat, les pistes
> et les questions ; **aucun code avant que l'utilisateur ait choisi.** À lire avec
> `plans/liberte-creative.md` : les deux chantiers se touchent (G1 est une règle
> du « filet »).

## La demande

L'utilisateur, le 2026-11-28 : les graphiques « ne sont pas assez nombreux et
pas assez originaux ». Avant cela, sur un flyer de festival : « j'ai rarement vu
un truc aussi moche et qui correspondait pas au design », et en mode Créatif il
veut éviter « les schémas trop simples comme ceux qu'on pourrait retrouver sur
PowerPoint ou Excel ».

Une galerie de tous les schémas actuels existe à la racine,
`schemas-mocky.html` (non commitée, l'utilisateur veut la garder pour ce
chantier). C'est la base de comparaison avant/après.

## L'existant

- `<Visual family doc>` : le modèle nomme une famille et écrit le contenu, la
  mise en page codée à la main dans `src/lib/capabilities/snippets/Visual.ts`
  dessine (G1–G4, `docs/visuals.md`, historique dans `plans/visuels.md`).
- **46 familles** (`VISUAL_FAMILIES`, `VISUAL_BOUNDS`, `FAMILY_USE` dans
  `src/lib/visuals/families.ts`, miroir MCP `server/mcp/visual-families.js`).
- **6 rendus** (`look` : flat, raised, block, glass, gradient, neon), **3
  variantes** (soft, solid, outline), **3 mouvements** (none, reveal, flow).
- Suivent la page sans le modèle : plancher typo par format (`typeFloorFor`),
  `radius` et `headingFont` de la direction (`setVisualDirection`), en Créatif
  `creativeLookFor` (block, glass sur fond sombre) et `VISUAL_CREATIVE_SECTION`.
- Contraintes à respecter : boîtes en HTML et connecteurs en SVG (pour que la
  .pptx reste éditable), chiffres vérifiés contre la demande (G3,
  `lib/visuals/check.ts`), « une seule `<Visual>` par page ».

## Pourquoi ça paraît pauvre — hypothèses à vérifier sur la galerie

1. **Tout est boîte + texte.** Même avec 46 familles, la grammaire visuelle est la
   même : rectangles arrondis, étiquettes, connecteurs. Les rendus repeignent les
   rectangles sans changer de vocabulaire (G1 : `look` ne déplace jamais une
   boîte).
2. **Pas d'illustration** : ni icônes, ni pictogrammes, ni dessin par élément.
   Napkin en met partout ; c'est le premier signe « fait main ».
3. **Pas de hiérarchie forte** : aucun élément mis en vedette (un grand chiffre,
   une étape soulignée), tout a le même poids.
4. **Une composition par famille** : une `timeline` est toujours la même timeline.
5. **Les graphiques de données** (bars, donut, line, radar…) ressemblent à des
   graphiques de tableur, sans annotations ni mise en scène éditoriale.

## Pistes

### A. Plus de familles

Candidates absentes aujourd'hui, à trier avec l'utilisateur :

- *données* : sankey, waterfall, bullet chart, slope chart, dumbbell, lollipop,
  bubble / cercles empilés, sunburst, heatmap / calendrier, jauge, thermomètre,
  isotype (pictogrammes répétés), small multiples ;
- *structure* : organigramme, swimlane, réseau, cible (bullseye), engrenages,
  puzzle, sablier, iceberg, montagne / parcours en relief, spirale, timeline
  circulaire, carte de chaleur des risques ;
- *éditorial* : chiffre-clé géant annoté, citation + chiffre, « avant / après »
  illustré, liste numérotée typographique.

Chaque famille coûte : ses bornes, son usage, sa mise en page, ses tests
(`Visual.test.ts`), le miroir MCP, la doc EN/FR, la galerie. Les grouper par lots.

### B. Plus de vocabulaire visuel (plus important que le nombre)

- **Icônes par élément** : un jeu d'icônes vendored (licence compatible AGPL,
  par ex. Lucide ISC, Tabler MIT), choisies par nom dans le `doc`, jamais
  dessinées par le modèle. Catalogue fermé, mais immense.
- **Nouveaux rendus** : croquis (rough.js, MIT), risographie / trame, isométrique,
  papier découpé, blueprint, tableau noir, éditorial magazine, brutaliste. Un
  rendu peut changer les traits et les textures, pas seulement les fonds.
- **Mise en vedette** : un champ `emphasis` (l'élément principal grossit, prend
  l'accent, reçoit une annotation).
- **Variantes de composition** par famille : orientation, densité, alternance,
  disposition radiale ou en grille, un `layout` choisi dans une liste fermée.
- **Annotations éditoriales** sur les graphiques de données : valeur mise en
  avant, ligne de repère, légende intégrée, titre qui dit la conclusion.

### C. Laisser le modèle décorer (lien avec la liberté créative)

Garder la mise en page mesurée (G1 : boîtes, tailles, contraste), mais permettre
au modèle d'ajouter **par-dessus** des ornements SVG libres (formes, traits,
textures) dans une couche dédiée, hors des boîtes, sans texte. Ça dépend de la
décision prise dans `plans/liberte-creative.md`.

### D. Choisir la bonne famille plus souvent

Une partie de la pauvreté vient du choix : le modèle prend `steps` ou `stats`
par défaut. Pistes : `FAMILY_USE` plus discriminant, un choix par Jev (comme le
type d'écran en mode Auto), ou deux familles proposées puis comparées.

## Questions à poser à l'utilisateur

1. Priorité : **plus de familles** (A) ou **plus de vocabulaire** (B : icônes,
   rendus, mise en vedette) ? L'hypothèse de ce document est que B compte plus.
2. Quels exemples il trouve réussis (Napkin, captures de magazines, sites) ? Les
   mettre dans `bench/` comme références.
3. Les icônes : un jeu unique cohérent, ou plusieurs styles au choix ?
4. La piste C (décoration libre) est-elle voulue, ou les schémas doivent-ils
   rester entièrement mesurés ?
5. Faut-il garder « une seule `<Visual>` par page » ?

## Ce que la nouvelle conversation doit produire

1. Ouvrir `schemas-mocky.html`, lire `docs/visuals.md`, `plans/visuels.md`,
   `families.ts`, `Visual.ts` et les invariants G1–G4.
2. Faire valider les priorités par l'utilisateur.
3. Écrire le plan par lots dans `plans/visuels.md` (nouvelle section datée), avec
   pour chaque lot : familles ou rendus, fichiers, tests, doc EN/FR, mise à jour
   de la galerie.
4. Livrer lot par lot, chaque lot vérifié dans la galerie avant/après et dans un
   vrai document (flyer, post, rapport) rendu dans l'application.
