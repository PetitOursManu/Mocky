# Visuels à partir d'un texte — feuille de route

Suivi de travail, pas de la documentation (même statut que `motion-ultra.md`
et `sites-interactifs.md`). Référence étudiée : Napkin AI (napkin.ai, Napkin
Visuals et Napkin Slides), le 25/11/2026.

Révision inventoriée : `b1e07c0` (branche `feat/sites-interactifs`). Rien n'a
été mesuré ni prototypé : ce document est une lecture du code et du produit
de référence, pas un résultat d'essai.

---

## 13/12/2026 — « Choisir », sur l'option Schémas

L'utilisateur, après un essai concluant de la fenêtre : un bouton « Choisir »
sur la case Schémas, entre son icône et son interrupteur, utilisable au doigt.
Il ouvre la même fenêtre tout de suite ; le choix attend (`preDrawing`), la
case le nomme (« Choisi : … », le bouton devient « Changer ») et la génération
suivante le prend sans reposer la question, tant qu'il convient encore au
support (`pickFits`). Dans les deux composeurs (tuile et ligne).

Mesuré dans un navigateur (`scripts/kit-lab/options.html`, 320, 360 et 1280 px,
pointeur tactile émulé) : la cible fait 44 px de haut, un appui sur le bouton
ne bascule pas l'interrupteur et inversement. La mesure a trouvé deux défauts
que la lecture ne voyait pas — le bouton étiré sous la phrase (deux classes de
position), puis une cible rognée à 24 px (`overflow: hidden`) — et le jambage du
« g » de « Changer » coupé.

Pas vu dans l'application elle-même, seulement au banc.

**14/12/2026 — et le premier essai réel l'a montré.** « Choisir », un dessin
choisi, « Générer » : la fenêtre se rouvrait. La génération (`generate`) est une
fonction mémorisée dont la liste de dépendances est tenue à la main, sans règle
de lint ; `preDrawing` n'y était pas, donc sans frappe entre-temps la fonction
restait celle d'avant le choix. `diagramsOn` y manquait depuis toujours, caché
par le fait que taper la demande refait la fonction à chaque touche. Les deux y
sont, et `tests/composer-run-deps.test.js` lit le fichier pour le vérifier. Le
banc ne pouvait pas le voir : il monte la case seule, sans le composeur.

## 13/12/2026 — le choix du dessin, pour tous les écrans

Après le correctif A5, l'essai de l'utilisateur a rendu un schéma de Mocky.
Sa demande ensuite : que les dessins travaillés de la journée soient proposés
AVANT les anciens schémas ; que le bouton Schémas existe pour tous les types
d'écran ; que la fenêtre propose des dessins fixes ou à manipuler selon le type ;
qu'elle demande « papier ou web » quand le type n'est pas sûr ; et que le MCP
renvoie ce choix à l'assistant, qui le pose à son utilisateur. Fait :

- `lib/visuals/drawings.ts` : les quatre dessins travaillés (ce sont des sujets
  de la table des usages), ce qu'un support peut recevoir, l'ordre, celui qui
  est sélectionné à l'ouverture ;
- le classement (`server/decision/diagrams.js`) pose un choix de plus, dont
  « aucun » est la réponse habituelle ;
- la fenêtre (`DiagramPicker.tsx`) : où va l'écran (dit, ou demandé), les
  dessins travaillés dessinés en vrai, puis le catalogue ; l'adresse d'un plan
  de quartier s'y tape ;
- le composeur : Schémas sur tous les types ; le choix voyage en
  `NewScreenRequest.drawing` et devient le seul dessin de la génération ;
- MCP : `suggest_visual_families` renvoie `ask` et `drawings`, `create_design`
  et `add_screen` prennent `drawing` et `place`.

Reste : rien de cela n'a été vu avec un vrai modèle, sauf la fenêtre, regardée
au banc (`scripts/kit-lab/picker.html`). En Auto, Schémas n'est décidé que pour
un document ou quand le type n'est pas sûr : la question posée au modèle de
décision parle encore d'un document. Une demande qui nomme un dessin en mots
sans que Schémas soit coché ne passe pas par la fenêtre. La carte pop-up choisie
dans la fenêtre a une consigne neuve (`POPUP_CHOSEN_SECTION`), jamais essayée.

## 13/12/2026 — le premier schéma interactif d'un vrai modèle, et ce qu'il a montré

Premier essai de l'utilisateur sur son instance : une page de tarifs « avec un
schéma interactif ». Rendu refusé (« horrible »). Lu dans le code de l'écran :
aucun `<Visual>` ; un `CustomMountainPlanner` fabriqué par l'étape des créations
(ardoise et blanc sur une page charbon et orange) ; une seconde montagne tracée
à la main à côté, avec un second curseur. Le kit des schémas était chargé et la
consigne du schéma jouable était dans la demande : ils ont perdu contre une
création faite exprès et contre le silence sur qui dessine.

Corrigé (invariant A5) :

- l'étape des créations sait ce que Mocky dessine (`KIT_DRAWS`), refuse sans
  modèle un élément qui est un schéma (`isKitDrawing`), et ne fabrique ni ne
  propose aucun élément sur un écran dont la demande réclame un dessin du kit ;
- une page web reçoit `VISUAL_PLAY_ON_PAGE_SECTION` : UN schéma, par
  `<Visual>`, dans les couleurs de la section, ses boutons pour seules
  commandes.

Reste : ce correctif n'a pas été vu avec un vrai modèle. Et si la page revient
encore sans `<Visual>`, il n'y a aujourd'hui qu'une notice (`playMissing`) — une
passe de correction, gardée seulement si elle est meilleure (le modèle de
`brief-fix`), serait l'étape suivante. Une création n'a toujours rien des
couleurs de la page où elle sert.

## 13/12/2026 — impression, web, ou les deux

Demande de l'utilisateur, après un essai : un flyer A4 à qui il avait demandé
une carte pop-up est revenu sans carte et sans un mot, et rien ne disait que les
trois dessins ajoutés ce jour-là (schéma jouable, carte pop-up, plan de
quartier) ne vont pas tous sur le papier. Décidé avec lui : trois étiquettes —
`Impression`, `Web`, `Impression et web` — et une règle, *un document est fixe*.
Fait (invariant G7) :

- `lib/visuals/usage.ts` : la table (`SUBJECT_USAGE`), ce qu'une demande réclame
  à un document et qu'il ne peut pas porter (`webOnlyAsked`, lu sans modèle), la
  consigne au modèle (`stillDocumentSection`), la phrase à la personne
  (`stillDocumentNotice`), ce qu'un code porte et qu'un fichier montre fixe
  (`liveIn`) ;
- un nouvel écran et une modification (écran entier, élément, runner MCP)
  répondent : le schéma jouable n'est plus écrit sur un document — l'écran
  Visuel compris, qui en est un — et la carte pop-up demandée à un document est
  dessinée à plat, avec la notice ;
- dans les composants : un `<Visual>` dans un `<Doc>` ne dessine plus sa machine
  (l'aperçu montrait des boutons que le PDF n'avait pas), un `<PlaceScene>` sur
  le papier ne dessine plus ses deux boutons ;
- l'étiquette (`UsageBadge.tsx`) dans le choix du schéma — avec la réponse à la
  demande AVANT la génération — et dans « Visuel… », où l'animation n'est plus
  proposée sur un document ;
- le contrôle avant export gagne la ligne `Mouvement et interaction`.

Reste, et rien de cela n'a été essayé dans l'application avec un vrai modèle :

- **Un schéma jouable SEUL sur le web.** L'écran Visuel est un document ; un
  schéma jouable se demande donc dans une page web, qui passe par Muse et Motion
  Ultra. Une destination « web » pour le type Visuel serait le chemin court — à
  décider avec l'utilisateur ;
- **Le style « blueprint ».** L'utilisateur parlait d'un rendu technique à
  utiliser sur les deux supports (idée d'un skill étudié, rien n'en est repris).
  Il n'existe pas dans Mocky : le rendu de ce nom a été retiré le 30/11 avec les
  autres, et l'isométrique écarté le 28/11. S'il est dessiné, il entre dans la
  table comme `both` ;
- le plan de quartier sur un document n'a pas été vu dans un vrai PDF.

## 13/12/2026 — schémas jouables

Demande de l'utilisateur : reprendre à notre façon l'IDÉE d'un schéma qu'on
manipule (une machine à états derrière le dessin, des boutons qui sont des
événements, un geste interdit refusé avec sa raison), sans rien reprendre du
skill étudié — sa licence est non commerciale, donc incompatible avec la nôtre
(`docs/license.md`). Rien n'en a été copié : ni code, ni dessin, ni texte. Fait :

- `doc.play` (`families.ts`, `lib/visuals/play.ts`) : un départ, jusqu'à quatre
  événements, chacun avec ses mouvements par indice d'élément, une phrase par
  mouvement et la phrase de refus ; le modèle n'écrit que des mots et des règles ;
- dans `<Visual>` : un cadre autour de l'état courant, qui glisse d'une étape à
  l'autre (rond autour d'un repère rond), une ligne d'état et les boutons dans
  une bande prise sur la boîte AVANT la mise en page — aucune famille ne sait
  qu'un schéma peut être joué ; rendu atlas, rien de dessiné à la main ;
- un contrôle sans modèle (`checkVisualPlay`), après un nouvel écran et après une
  modification : une machine qui ne tient pas est retirée entière, avec la raison ;
- demandé par les mots de la demande (`requestAsksForPlay`), le kit forcé aussi
  sur un écran de site, la section `VISUAL_PLAY_SECTION` ;
- une capture, un export ou une impression dessinent le schéma seul.

Regardé dans Edge sur huit cas (logigramme, cycle, route sinueuse, ligne de
bus, convoyeur, échelle, chevrons, logigramme en largeur de téléphone) : clics,
refus, retour au départ, géométrie de la bande. Deux défauts trouvés là et
corrigés : le cadre entourait le titre d'un cycle au lieu de sa première étape,
et les boutons étaient à la taille d'une note de bas de page.

Reste : une vraie génération dans l'application (le modèle écrit-il une machine
juste ?) ; sur le convoyeur le cadre entoure les mots et pas la machine dessinée
au-dessus ; aucun réglage dans « Visuel… » (retirer la machine se demande dans
une modification) ; `familyRefusal` ne sait pas qu'une famille qui dessine moins
d'éléments rend des mouvements injouables — le composant les ignore alors.

### Le même jour : « plus de schéma simple »

Devant le logigramme et le cycle du banc d'essai, l'utilisateur : « je ne veux
plus voir de schéma comme cela dans Mocky ». Neuf familles quittent l'offre
(`VISUAL_RETIRED`, miroir MCP compris) : cycle, logigramme, moyeu, convergence,
équation, arbre de décision, tuiles, pyramide, puzzle — des cases étiquetées
reliées par des traits, planche derrière ou non. Il en reste 110. Leurs mots
sortent des consignes (carte du modèle, brief Visuel, section Créatif, outil
MCP), `relations` n'est plus décrit au modèle (plus aucune famille proposée ne
le lit), et un écran déjà fait continue de se dessiner. Le schéma jouable
recommande désormais une route, une ligne, un convoyeur, une rangée d'objets.

Puis, sur la planche des vingt familles non thématiques restantes, il retire
les quatre plus dépouillées : nuage de mots, positionnement, spirale et roue.
Il en reste 106. Plus aucune famille proposée ne lit `axes`, `quadrants` ni les
positions `x` / `y` : ils sortent de la carte du modèle. Gardées : Venn, oignon,
cible, anneau, radar, chevrons, losanges, flèche de tendance. Une famille
retirée revient le jour où elle est dessinée au niveau des autres.

## 30/11/2026 — le rendu « Atlas », d'après la page de Codex

Retour de l'utilisateur après les lots 1 à 5 : « toujours moche », il manque
du détail (la montagne en exemple) ; moins de rendus, des dessins plus beaux.
Il a fait retravailler huit schémas par un autre modèle (fichier
`atlas-schemas-mocky.html`, hors dépôt) et demande de les intégrer et
d'appliquer le même niveau aux autres. Fait :

- un rendu `atlas`, écrit sur chaque nouveau visuel : papier chaud, palette
  adoucie, libellés en serif, une couleur profonde, un accent chaud pour les
  repères et les pastilles ;
- des PLANCHES sous les familles qui sont un lieu : paysage (route sinueuse,
  route en lacets), sommet (montagne), mer et iceberg à facettes, orbites
  (moyeu), piste (cycle), courbes de niveau (convergence), prairie (arbre de
  décision), repères d'imprimeur (puzzle) ;
- les compositions de la page : légendes en marge avec traits de rappel
  (iceberg, oignon, cible), cartons sur piquet (routes), pilules aux coins
  (moyeu), jonction cerclée (convergence), pastilles oui/non (arbre) ;
- moyeu, cycle, arbre de décision et convergence reviennent au catalogue (25).

Suite, le même jour : l'utilisateur garde **Atlas seul** et retire les quatorze
autres rendus (plat, relief, 3D, verre, dégradé, néon, éditorial, croquis,
brutal, riso, blueprint, papier découpé, tableau noir, illustré), code compris ;
un `look` ancien est dessiné en atlas. La fenêtre « Visuel… » n'a plus de choix
de rendu, `creativeLookFor` et le `finish` de `setVisualDirection` disparaissent.
Les seize familles sans planche en reçoivent une, posée par le moteur de rendu :
- paysage (chevrons, losanges, flèche de tendance), les mots sur des cartons ;
- dunes et pyramides lointaines (pyramide) ;
- orbites et halo (anneau, roue, cible, spirale, radar) ;
- mobilier de carte (logigramme, équation, Venn, tuiles, positionnement, nuage
  et les rondes) : cadre au bord gradué autour de la feuille, rose des vents sans
  lettre, échelle, courbes de niveau masquées autour des mots ;
- chaîne de montagnes : flancs à l'ombre, neige, chaîne lointaine, soleil, oiseaux.
Les huit schémas de Codex gardent leur planche telle quelle.

Puis, le même soir : quatre familles d'après des références de l'utilisateur,
dessinées par Mocky (train, goutte, métamorphose, pousse), une famille
`custom` (« planche libre ») pour ce qu'aucune ne couvre, et les dessins du
modèle : `motifs` (un groupe par élément, il remplace les objets du train, de la
métamorphose, de la pousse, ou fait la planche libre) et `scene` (un paysage à
lui sous n'importe quelle famille). Liste blanche du décor avec un budget plus
large (`ART_LIMITS`), couleurs ramenées aux encres de la planche, plancher de
détail (6 formes par motif, 20 par scène) sous lequel le dessin de Mocky revient.
L'adoucissement passe de 28 % à 14 % : le bleu restait gris mauve.

Reste : une vraie génération dans l'application (le modèle dessine-t-il au
niveau demandé ?) et l'export PowerPoint des planches.

Puis : dix-huit familles par thème (santé, éducation, argent, écologie,
cuisine, emploi, événementiel, transport, numérique, habitat, administratif,
sport, petite enfance, agriculture, industrie, sécurité, culture, solidarité),
chacune un objet illustré par élément, posées par deux moteurs communs
(`objectRow`, `objectStack`) ; les textes posés sur un objet le sont sur la
teinte où ils sont mesurés (`onFill`), les décors qui passent derrière des mots
sont masqués autour d'eux (`wordMasked`).

## Plan du 29/11/2026 — le genre Napkin, sur un catalogue trié

Demande : les schémas sont « beaucoup trop simplistes et vraiment pas
suffisamment beaux » ; référence, une planche Napkin (objet illustré central,
une icône par élément, descriptions courtes, pastels doux, contours fins,
lumière). Plutôt qu'un classement fait par Claude, l'utilisateur a **trié lui-même
les 63 familles** sur une page de la galerie avec un bouton « Garder » par
schéma, et entouré ce qu'il veut sur une planche AntV Infographic.

**Gardées (14)** : flow, mountain, spiral, switchback, winding-road, iceberg,
target, onion, pyramid, equation, puzzle, venn, quadrant-chart, radar.
**Jetées** : les 49 autres et les 5 graphiques du pack Charts (dans la galerie
seulement : le pack sert les écrans d'application et reste).

**Références voulues** (AntV, entourées) : losanges en zigzag reliés par un
trait ; anneau de segments à icônes ; chaîne de montagnes colorées ; quatre
tuiles colorées ; frise de chevrons datés ; frise en S ; pyramide à icônes et
libellés latéraux ; roue à parts égales et disque central ; route serpentine
verticale numérotée ; et, de la galerie AntV, `chart-wordcloud`, `list-zigzag`
(grande flèche en dents de scie) et `sequence-circle` (hexagone de flèches).

| Lot | Contenu |
|---|---|
| 1 | Catalogue réduit aux 14 : `VISUAL_RETIRED`, rendu conservé |
| 2 | Les 14 au niveau Napkin (pastilles d'icônes, contours, lumière, détails) |
| 3 | Compositions : chaîne de montagnes, pyramide latérale, route en S, serpentin vertical |
| 4 | Familles : anneau de segments (+ flèches), roue, quatre tuiles, chevrons |
| 5 | Familles : losanges en zigzag, flèche en dents de scie, nuage de mots |

### État au 30/11/2026 — lot 1 livré

`VISUAL_RETIRED` et `VISUAL_OFFERED` (`families.ts`) : la fiche du modèle, les
intentions (quatre groupes), `list_visual_families` et `create_visual` (MCP,
miroir `VISUAL_RETIRED` / `VISUAL_OFFERED_IDS`) et le sélecteur de « Visuel… »
ne proposent plus que les 14 ; une famille retirée n'y apparaît que tant
qu'elle est celle de l'écran. Rien n'est retiré de `snippets/Visual.ts`. Les
usages des 14 ne renvoient plus vers une famille retirée (test), les consignes
des types hôtes et du type Visuel nomment les 14, la phrase des compositions
disparaît de la fiche (aucune famille gardée n'en a encore). La galerie est
rangée par les quatre intentions, les retirées en dernier ; le pack Charts en
sort. `DonutChart` : sa mise en page ne dépend plus de Tailwind (le total
recouvrait la légende sans lui).

### État au 30/11/2026 — lot 5 livré

Trois familles de plus (70 au total, 21 proposées) : `diamonds` (losanges
pleins éclairés posés sur leur propre tranche, en zigzag le long d'une ligne,
une icône en jeton blanc, les mots au-dessus des hauts et au-dessous des bas),
`trend-arrow` (la `list-zigzag` d'AntV : un ruban épais en dents de scie avec
sa tranche dans l'ombre, une pointe, une étape à chaque coude ; composition
`falling`), `wordcloud` (la `chart-wordcloud` : mots à plat placés en spirale
du centre, cinq tailles = cinq rôles, chacun dans sa couleur mesurée à 4,5:1 ;
`value` = le poids quand le texte donne un compte, sinon l'ordre ; G3 retire un
compte inventé et l'ordre reprend). Nouveaux traits : `ribbon`, `lift` (une
forme debout sur sa tranche), `colorWord`. Le plan du 29/11 est terminé.

### État au 30/11/2026 — lot 4 livré

Quatre familles, proposées au modèle (67 au total, 18 proposées) : `ring`
(anneau de segments pleins, une icône en jeton blanc sur chacun, les mots à
l'extérieur du côté de leur segment ; composition `arrows` = les segments en
flèches qui se poursuivent, la `sequence-circle` d'AntV), `wheel` (roue à parts
égales et nommées, les mots DANS les parts mesurés sur leur couleur, le titre
dans un disque central), `tiles` (deux à six grandes tuiles pleines, pastille
blanche à icône), `chevrons` (bande de flèches numérotées, les mots au-dessus
et au-dessous en alternance). Nouveaux traits de dessin : forme `strong` (la
couleur même, éclairée en illustré), `paint: 'ground'`, jeton `inverse`, mots
`onFill` posés sur une forme sans boîte à eux. Vedette : la roue n'en a pas
(`STAR_PLACE`). Usages, intentions, miroir MCP, noms FR/EN, pictos du dialogue,
galerie, doc.

### État au 30/11/2026 — lot 3 livré

Quatre compositions sur les familles gardées (`VISUAL_LAYOUTS`) : montagne
`range` (un sommet par étape, de plus en plus haut, enneigé en illustré, les
étapes numérotées dessous), pyramide `side` (triangle en tranches avec une
pastille d'icône chacune, les mots en face, un filet entre les deux), route
sinueuse `s-curve` (aller à droite, un virage, retour à gauche ; les bandes de
texte prennent ce que le virage laisse, assez pour qu'une épingle ne touche pas
la route du dessus), route en lacets `vertical` (épingles de haut en bas, les
mots à l'extérieur de chaque virage). Fiche du modèle, « Visuel… » (FR/EN), doc.

Limite vue : dans un cadre de 400 px, la chaîne de cinq sommets ne loge pas
« programmation » au plancher de 11 px — comme les autres familles serrées.

### État au 30/11/2026 — lot 2 livré

Un quatorzième rendu, `illustrated`, écrit par Mocky sur chaque NOUVEAU visuel
qui n'en nomme aucun (`setVisualDirection({ illustrated: true })` dans
`runNewScreen` ; le Créatif l'emporte). Un écran existant sans `look` reste plat.
Panneaux pastel au contour fin de leur couleur, lumière du haut et ombre douce
de la même couleur ; chaque icône dans une pastille éclairée à liseré blanc —
à côté des mots dans une case lue depuis son bord (`iconSide` : la mise en page
ajuste le texte dans la largeur qui reste, aucune case ne bouge), au-dessus
ailleurs (`iconBadge`) ; titres dans la couleur de leur élément, mesurés à 4,5:1.
Pastilles des routes, de la spirale et de la montagne en jetons éclairés ;
anneaux de l'oignon, de la cible et du Venn en dégradés radiaux. Montagne : un
second sommet plus pâle, une face à l'ombre, une calotte de neige. Iceberg :
eau qui fonce en profondeur, glace blanche. Pyramide : une icône par étage.
Puzzle : les attaches prennent la couleur de leur pièce à leur hauteur, sans
contour, pour se lire comme une bosse.

Non fait : radar et positionnement sont inchangés (leurs points et leur
polygone n'ont rien de « boîte »), à revoir avec le lot 4.

## Plan du 28/11/2026 — des schémas plus nombreux et plus originaux

Demande de l'utilisateur (`plans/schemas-plus.md`) : les schémas « ne sont pas
assez nombreux et pas assez originaux », « trop PowerPoint ou Excel ».
Références et constat sur la galerie : `bench/visuels-references.md`.
**Rien n'est codé** : ce plan attend sa validation.

### État au 28/11/2026 — lot 10 livré (non commité)

Commit du lot 9 : `ce2a236`. `VISUAL_INTENTS` (`families.ts`) range les 63
familles en dix intentions (un chiffre qui fait le point, des quantités à
comparer, ce qui a changé, les parts d'un tout, un flux, un processus, le temps,
une structure, des options, une liste) ; la fiche du modèle les présente ainsi,
demande l'intention d'abord et place les familles générales (`steps`,
`stats`, `bars`, `card-grid`, `checklist`) en dernier de leur groupe.
27 usages gagnent la phrase qui les distingue de leur voisine (« with three or
four parts, a donut reads faster »…). Miroir MCP recopié, test : chaque famille
dans exactement un groupe.

**Mesure** (12 textes français, `bench` hors dépôt ; deux agents Claude neufs,
l'un avec la fiche d'avant, l'autre avec celle d'après, sans connaître
l'attendu) : 11 choix sur 12 identiques, et déjà spécifiques avant (donut,
tableau comparatif, arête de poisson, grand chiffre, citation, cascade, pente,
couloirs, iceberg, objectif). Seul écart : l'évolution du public sur cinq ans
passe de `columns` à `line`. Familles générales choisies : 2 avant
(`steps`, `columns`), 1 après (`steps`, sur une vraie méthode en cinq
étapes — juste).

Conclusion honnête : avec un modèle de ce niveau, la fiche d'avant choisissait
déjà bien ; le gain mesuré est faible. Le « toujours étapes ou chiffres clés »
observé vient plus probablement d'un modèle plus faible (celui du compte n'a pas
été essayé — pas de clé ici) ou des pages hôtes (un flyer, un rapport) où le
schéma n'est qu'une partie de la page. À faire avec une clé : la même mesure
avec le fournisseur du compte, puis, si elle ne bouge pas, le choix par Jev
(non décidé).

### État au 28/11/2026 — lot 9 livré (non commité)

Commit du lot 8 : `624fa21`. Six familles de structure : `swimlane` (les
couloirs dans `criteria`, chaque étape avec `y` = l'indice de son couloir,
coudes quand le travail change de mains — nouvelle condition `lanes`),
`hourglass` (bandes dont la largeur suit la distance au point le plus étroit :
la vedette, sinon le milieu), `puzzle` (grille serrée, une attache par bord
commun, dans la couleur de la pièce à qui elle appartient, les mots tenus hors
de sa portée), `mountain` (une montagne au centre, un sentier en pointillé du
pied au sommet, les étapes dans les marges avec un trait fin), `spiral`
(spirale du centre vers l'extérieur, étapes numérotées et reprises dans la
colonne), `heatmap` (une ligne par élément, `criteria` pour les colonnes,
une seule couleur dont l'intensité suit le nombre de la case).

Corrigé en route : une ligne en pointillé (la ligne de repère du lot 2 aussi)
perdait ses pointillés pendant l'animation d'entrée — elle ne s'anime plus en
tracé.

Limites : les chiffres des cases d'une grille de chaleur ne sont pas vérifiés
contre le texte (comme les cases d'un tableau comparatif) ; les couloirs sont
serrés au-delà de cinq étapes sur un petit format.

### État au 28/11/2026 — lot 8 livré (non commité)

Commit du lot 7 : `d8a53a4`. Six familles de données : `waterfall` (premier
et dernier éléments = totaux depuis zéro, les autres = hausses et baisses en
couleurs de sens), `slope` (champ `from` nouveau : le chiffre d'avant, les
deux moments dans `axes`), `bullet` (`total` = l'objectif, un trait à
l'encre), `gauge` (demi-cercle, `%` ou `total` comme maximum), `bubbles`
(aires, empilement glouton dans les proportions du cadre ; plus petite bulle à
42 % du diamètre de la plus grande, pour que ses mots tiennent — c'est un écart
assumé à l'exactitude des aires, le chiffre reste écrit), `sankey` (colonnes
par profondeur, rubans à l'échelle des `value` portées par les `relations`).

G3 étendu : `from`, `total` et la `value` d'une relation sont vérifiés ; une
baisse se lit en taille (« une baisse de 80 » vaut -80). Corrigé en route : le
retrait de chiffres laissait une virgule orpheline en fin d'objet. Le test de
chevauchement compare deux disques comme des disques.

Limites vues : les étiquettes de la cascade se coupent dans un cadre étroit ;
les étiquettes du flux sont posées sur les rubans (avec un fond).

### État au 28/11/2026 — lot 7 livré (non commité)

Commit du lot 6 : `5666cd6`. Cinq familles éditoriales : `hero-stat` (un
chiffre en très grand — la vedette ou le premier — sa phrase à côté, jusqu'à
deux chiffres en pied ; seule famille avec `pictogram` à accepter un seul
élément), `quote-stat` (exactement deux éléments, la citation dans le
`detail` de l'un, le chiffre dans la `value` de l'autre — nouvelle condition
`someValue`), `big-list` (grands numéros, filets, deux colonnes au-delà de
trois points sur un format large), `iceberg` (l'eau en fond, la pointe et la
masse en formes remplies, le premier élément au-dessus de la ligne, les autres
dessous), `target` (anneaux translucides, flèche en plein cœur, étiquettes à
droite comme l'oignon). Bornes, usages, miroir MCP, noms FR/EN, pictos du
dialogue, section « Éditorial » de la galerie. Les tests de géométrie
existants couvrent les cinq (dans le cadre, sans chevauchement, mots longs).

Limite vue : à la taille de la galerie, la cible et la liste numérotée perdent
leurs détails, comme les autres familles serrées.

### État au 28/11/2026 — lot 6 livré (non commité)

Commit du lot 5 : `0f47212`. `decor` sur `<Visual>` : du SVG dans un repère
0–100 étiré au visuel. `lib/visuals/decor.ts` (`cleanVisualDecor`) : liste
d'autorisations (formes, groupes, dégradés, attributs fermés, couleurs ramenées
à la palette du visuel, 80 éléments, 8 000 caractères), fonction autonome
injectée telle quelle dans le snippet (`.toString()`), donc une seule
implémentation pour le contrôle et la frame. Après génération
(`checkVisualDecor`, dans `runNewScreen`) : un décor avec le moindre élément
refusé est retiré entier, avec un avis. Dans la frame : couche SOUS le schéma,
masque autour des cases qui portent des mots (marge seulement pour les mots
posés sans fond), de l'en-tête et du pied ; ids renommés par visuel.
« Visuel… » : « Retirer le décor ». Invariant **G5** (EN + FR), G1 complété.
Galerie : « Décor : avec / sans » (`scripts/visual-gallery/decor.json`).

Vu sur la galerie : un décor sous de grandes cases pleines ne se voit qu'aux
bords — c'est voulu (G5), et la fiche dit au modèle de viser les marges et les
fonds. Non vérifié : un décor écrit par un vrai modèle.

### État au 28/11/2026 — lot 5 livré (non commité)

Commit du lot 4 : `2583edc`. `VISUAL_LAYOUTS` (`families.ts`) et l'attribut
`layout` : étapes (cards, circles, staggered, column), frise (auto,
vertical), chiffres clés (grid, hero, plain), barres (bars, lollipop), cycle
(boxes, circles), grille de cartes (grid, bento), liste à cocher (list,
columns). La première est le dessin d'avant ; un nom inconnu aussi. « Visuel… »
gagne la ligne Composition ; un changement de famille retire une composition
que la nouvelle ne connaît pas. Tests : chaque composition, trois formats, au
minimum et au maximum d'éléments — dans le cadre, sans chevauchement, chaque
élément présent.

Écarts : **pas de `dumbbell`** (il faut deux valeurs par élément, le schéma
n'en a qu'une) ; **pas de `chevrons`** pour les étapes (une flèche découpée
demande `clip-path`, qu'html2canvas ne dessine pas) — remplacés par
`staggered` ; boutons texte dans « Visuel… », pas de vignettes. Limite vue : la
frise verticale, dans un petit cadre, perd ses détails comme la frise étroite
d'avant.

### État au 28/11/2026 — lot 4 livré (non commité)

Commit du lot 3 : `199ec86`. Sept rendus de plus dans `VISUAL_LOOKS` :
`editorial` (filet au-dessus, pas de case, la vedette seule remplie),
`sketch` (contours tremblés à deux passes, `mockyVisualWobble` déterministe,
hachures en motif `data:`), `brutal` (contours noirs épais, ombre pleine
décalée), `riso` (trame de points, deuxième encre décalée en
`mix-blend-mode: multiply`), `blueprint` (fond bleu imposé, grille, chasse
fixe), `paper` (feuille de dessous décalée et inclinée, ombres), `chalk`
(ardoise imposée, craie tracée à la main). Aucune bibliothèque : le tremblé est
écrit dans le snippet. Aucune case ne bouge (le test le vérifie pour les treize
rendus) ; chaque mot est mesuré à 4,5:1 sur ce qu'il recouvre (hachures, trame),
un test relit les paires couleur/fond dans le balisage.

Écarts : riso et papier découpé ne changent pas le fond de la page (le plan
disait « papier clair » pour riso) ; les liaisons d'un rendu à la main sortent
en images dans le .pptx (un tremblé n'est pas une forme), les cases et les mots
restent éditables. `creativeLookFor` reste inchangé (bloc, verre sur fond
sombre) ; la section Créatif propose les nouveaux rendus au modèle. Non vérifié :
le rendu dans html2canvas (capture, exports) des motifs `data:` et du
`mix-blend-mode`, à regarder sur un vrai export.

### État au 28/11/2026 — lot 3 livré (non commité)

Commit du lot 2 : `e740df1`. `visualsPerPage(page)` dans `families.ts` :
**1** sur un format social, une slide, une carte ou un A6 (ce qui se voit d'un
coup d'œil), **2** sur un A5, **3** sur un A4 ou plus grand et sur une page web
sans format. `visualAskedSection(page)` remplace la phrase de
`VISUAL_ASKED_SECTION` ; les briefs du rapport, de l'article et de la
documentation disent « jusqu'à trois », ceux des posts gardent « un ». Écart au
plan : l'article est compté comme document (une page longue qu'on lit), le type
« Visuel » reste à un (la page EST le visuel).

### État au 28/11/2026 — lot 2 livré (non commité)

Commit des lots 0 et 1 : `7422872`.

**Vedette.** Un post-traitement de la mise en page (`mockyVisualLayout`) : l'élément
`emphasis` garde la place que lui donne sa famille (moyeu, arbre, Venn,
convergence, comparaison…) ; ailleurs sa case grandit (×1,12 / 1,07 / 1,035,
la première qui tient dans le cadre sans toucher une voisine), elle est remplie
de sa couleur, et ses mots à côté d'un graphique passent en couleur et en gras
(mesurés à 4,5:1). Sur un graphique (`STAR_FOCUS` : barres, colonnes, courbe,
anneau, treemap, jauges, pictogramme, chiffres clés, entonnoir) les autres
passent en un gris mesuré à 3:1. Sans `emphasis`, le dessin est celui d'avant.

**Notes.** `note` sur un élément (140 caractères au plus) : posée à côté de sa
case ou de sa barre, sinon dans la place libre la plus proche (balayage du
cadre), jamais sur une case ni sur un trait, avec un trait fin ; faute de place,
écrite dans la case après le détail. Trois au plus par visuel.

**Ligne de repère.** `reference: { value, label }` sur barres, colonnes et
courbe : pointillé en SVG (un pointillé n'est pas une forme .pptx), étiquette
au bout libre de la ligne, l'échelle l'inclut. G3 l'étend : `inventedReference`
+ `dropVisualReference`, retirée entière.

Écarts au plan : **pas de champ `takeaway`** — la fiche demande que le
`title` d'un graphique dise la conclusion, ce qui donne le même résultat sans
nouveau champ ; **pas de mode `focus` à part** — il découle de la vedette sur
un graphique. « Visuel… » gagne « En vedette » (`setVisualEmphasis`). La
galerie gagne « Vedette : avec / sans » (`scripts/visual-gallery/stars.json`).

### État au 28/11/2026 — lots 0 et 1 livrés (non commités)

**Lot 0.** `npm run gallery:visuals` (`scripts/visual-gallery.mjs`) régénère
`schemas-mocky.html` depuis le vrai `VisualSource` ; page, script et exemples
dans `scripts/visual-gallery/`. `schemas-mocky-avant.html` garde la galerie
d'avant (charset ajouté). Les deux sont ignorés par git. La galerie gagne un
sélecteur « Icônes » (Anciennes, Trait, Fin, Gras, Plein, Deux tons), et les
exemples une icône par élément sur 30 familles. Trouvé en route : l'ancienne
galerie n'avait pas le pack `Icon`, ses 3 familles à icônes n'en dessinaient
aucune. Briefs : `bench/briefs/visuel-{flyer,rapport,post}.md`. **Pas encore
générés** : il faut une clé de fournisseur (ou le moteur MCP « client »).

**Lot 1.** Phosphor 2.1.1 (MIT), devDependency exacte. Écarts au plan :

| Plan | Réalisé | Pourquoi |
|---|---|---|
| Seules les icônes nommées partent dans la frame | **Un fichier par style** (`public/icons/phosphor-<style>.js`, ~650 Ko, ~190 Ko gzip), chargé par la frame au premier besoin, gardé en cache | Le srcDoc est construit de façon synchrone : filtrer par nom aurait mis les 1 512 × 5 icônes dans le bundle de l'app. Même choix que les polices Tegaki |
| `src/lib/visuals/icons.json` avec les chemins | `iconNames.json` (noms + catégories, 59 Ko) committé ; les chemins sont générés et ignorés par git, comme `public/fonts/` | Le lockfile épingle le paquet ; rien à ajouter à `VENDOR.md` |
| Six graisses | **Cinq styles** : `line`, `thin`, `bold`, `fill`, `duotone` | `light` ne se distinguait pas assez de `thin` et `line` |

Ce qui est en place : `iconStyle` sur `<Visual>` ; sans lui, un nom de l'ancien
`Icon` se dessine comme avant (et un nom inconnu, qui laissait une case vide,
prend Phosphor `line`) ; `setVisualDirection({ icons: true })` écrit le style
d'après la direction sur chaque nouvel écran (`iconStyleFor`) ; « Visuel… » :
ligne « Icônes » et sélecteur par élément avec recherche (`VisualIconPicker`,
`setVisualItemIcon`) ; la fiche du kit propose ~140 noms par thème ; un export
de code embarque les icônes utilisées (`iconsFor`) ; NOTICE, licence, crédits,
doc EN/FR. Vérifié dans Edge (Playwright) : une frame `allow-scripts` charge le
style à la demande, dessine les icônes et libère `__mockyStillPending`.

Non fait : G4 étendu (contraste 3:1 mesuré sur l'icône) — l'icône prend déjà
la couleur de marque mesurée de sa case, à vérifier famille par famille ; les
icônes sont petites dans les cartes (≈ 1,15 × la taille du libellé), à revoir
avec la mise en vedette (lot 2).

### Décisions de l'utilisateur (28/11)

| Question | Réponse |
|---|---|
| Quel chantier d'abord | **Les schémas**, la liberté créative (`plans/liberte-creative.md`) ensuite |
| Plus de familles ou plus de vocabulaire | **Les deux** : le vocabulaire d'abord, puis les familles par lots |
| Icônes | **Plusieurs styles**, choisis selon la direction |
| Décor libre du modèle par-dessus un schéma | **Oui, partout** (pas seulement en mode Libre) |
| « Une seule `<Visual>` par page » | **Gardée pour un écran** (post, visuel seul), **levée pour un document** |
| Références | Choisies par Claude, à valider (`bench/visuels-references.md`) |

### Ce qui reste vrai

G1 change de portée, pas de sens : le modèle **nomme** la famille, la
composition, le rendu et le style d'icônes, et **écrit** le contenu ; la mise en
page mesurée reste à Mocky. La seule chose que le modèle dessine est le décor
(lot 6), dans une couche qui ne porte aucun mot et ne recouvre aucun texte.
Inchangés : boîtes en HTML et connecteurs en SVG (.pptx éditable), G3 (chiffres
du texte), G4 (une taille par rôle, encre mesurée), un rendu qui ne déplace
jamais une boîte. Chaque nouvel attribut a une valeur par défaut qui redonne le
dessin d'aujourd'hui : un écran existant se redessine à l'identique.

### Ordre des lots

| Lot | Contenu | Taille |
|---|---|---|
| 0 | Banc de mesure : galerie générée, briefs de référence | S |
| 1 | Icônes en plusieurs styles | M |
| 2 | Mise en vedette et annotations | M |
| 3 | Plusieurs schémas par page de document | S |
| 4 | Sept nouveaux rendus | L |
| 5 | Compositions par famille | M |
| 6 | Décor libre | M |
| 7 | Familles éditoriales (5) | M |
| 8 | Familles de données (6) | L |
| 9 | Familles de structure (6) | L |
| 10 | Choisir la bonne famille | S |

Un lot est livré, vérifié, puis le suivant commence. Chaque lot touche au
minimum : `families.ts` (+ son test), `snippets/Visual.ts` (+ `Visual.test.ts`),
la fiche du kit (`capabilities/registry.ts`), « Visuel… »
(`ScreenVisualDialog.tsx`, `i18n/parts/visuals.ts` FR + EN), le miroir MCP si
le catalogue bouge (`server/mcp/visual-families.js`, son test), `docs/visuals.md`
+ `docs/fr/visuals.md` (tampon `source_hash`), la galerie avant/après.

**Fini quand**, pour chaque lot : la galerie montre le changement sur toutes les
familles concernées, sans débordement ni texte illisible ; un vrai document
(flyer A4, post carré, page de rapport) est généré dans l'application et
regardé ; `npx tsc --noEmit && npm test && npm run build` passe ; l'export
.pptx « éléments séparés » garde ses textes modifiables.

### Lot 0 — Le banc de mesure

La galerie actuelle est une copie figée du snippet collée à la main : elle ne
suivra pas les lots. Et servie par Vite, sans `<meta charset>`, ses accents
sortent cassés.

- `scripts/visual-gallery.mjs` : régénère la galerie depuis `VisualSource`, les
  bornes et les exemples « Plein Son » (`SAMPLES`, sortis dans un fichier de
  données). Une commande, `npm run gallery:visuals`.
- `schemas-mocky-avant.html` : la galerie d'aujourd'hui, gardée telle quelle
  (charset ajouté) comme point de comparaison. Les deux fichiers restent hors
  du dépôt, comme l'utilisateur l'a demandé.
- La galerie gagne les nouveaux sélecteurs à chaque lot (style d'icônes,
  vedette, composition, décor).
- Trois briefs dans `bench/briefs/` : `visuel-flyer.md` (festival, faits et
  horaires), `visuel-rapport.md` (une page de bilan chiffré),
  `visuel-post.md` (post LinkedIn, une méthode en étapes). Générés avant le
  lot 1 et après chaque lot, captures comparées.

**Point d'attention** : générer pour de vrai demande une clé de fournisseur.
Sans clé ici, ces essais passent par le moteur MCP « client » (la requête
exacte servie à un agent, comme à la clôture de la phase 1), ou c'est
l'utilisateur qui les lance.

### Lot 1 — Icônes en plusieurs styles

Aujourd'hui : 76 icônes au trait (`snippets/Icons.ts`), présentes sur 3 familles
sur 46 dans la galerie.

- **Jeu proposé : Phosphor** (MIT), environ 1 500 icônes en six graisses (thin,
  light, regular, bold, fill, duotone). Un seul jeu dessiné d'une seule main
  donne plusieurs styles qui restent cohérents ; trois jeux différents
  donneraient trois dessins. À confirmer : la licence (MIT, compatible AGPL),
  une ligne dans `NOTICE`.
- `npm run vendor:icons` : un script qui lit le paquet npm épinglé
  (devDependency, comme `@fontsource`) et écrit
  `src/lib/visuals/icons.json` (nom → chemins par graisse), committé comme le
  catalogue des polices. Pas de fichier dans `public/vendor/`.
- **Seules les icônes nommées par l'écran partent dans la frame**, comme
  `fontFaceCssFor` ne déclare que les polices nommées : 1 500 × 6 chemins
  pèseraient des centaines de Ko par aperçu.
- Nouvel attribut `iconStyle` sur `<Visual>` (`line`, `bold`, `fill`,
  `duotone`, `thin`). Sans attribut : écrit par Mocky d'après la direction, dans
  `setVisualDirection` (une direction aux angles vifs et à la typo lourde →
  `bold`/`fill`, une direction fine → `thin`/`line`). Changé sans frais dans
  « Visuel… ».
- Les 76 anciens noms restent valides : une table d'alias vers Phosphor, et un
  test qui vérifie que chacun se résout.
- La fiche du kit demande une icône sur chaque élément quand la famille en
  affiche, choisie dans une liste de noms donnée par thème (pas les 1 500).
- « Visuel… » : un sélecteur d'icône avec recherche, écrit aux offsets du
  parseur (G2).
- G4 étendu : une icône est mesurée contre sa surface au seuil 3:1 des
  éléments non textuels.
- Export .pptx : une icône reste une image (comme chez Napkin) ; le texte à côté
  reste une zone de texte.

### Lot 2 — Mise en vedette et annotations

`emphasis` existe, mais seules quelques familles le lisent (moyeu, comparaison,
Venn, arbre).

- **Chaque famille sait dessiner un élément en vedette** : il grossit dans la
  place que la mise en page lui réserve, prend l'accent plein, les autres
  passent au ton neutre. Un seul par document (déjà la règle). Écrit dans la
  mise en page, pas dans le rendu : c'est la seule exception à « la vedette ne
  bouge rien », et elle est calculée.
- **Mode `focus`** pour les graphiques de données : une couleur pour la
  vedette, un gris mesuré pour le reste — ce que fait la presse, l'inverse du
  tableur qui colorie chaque barre.
- **`note` sur un élément** (12 mots au plus) : une annotation reliée par un
  trait fin, posée dans la marge que la mise en page calcule. Pris dans le
  texte, comme un `detail`.
- **`takeaway` sur le document** : le titre qui dit la conclusion (« Le public
  a presque quadruplé en deux ans ») au lieu de l'étiquette (« Le public par
  édition »). La fiche du kit le demande pour les graphiques.
- **`reference` sur le document** (`{ value, label }`) : une ligne de repère
  sur barres, colonnes, courbe (objectif, moyenne). La valeur passe par G3
  comme les autres chiffres.
- Tests : la vedette est plus grande ou en accent dans chaque famille ; aucune
  boîte ne sort du cadre ; une `reference` inventée est retirée par
  `checkVisualFigures`.

### Lot 3 — Plusieurs schémas par page de document

`checkVisualFigures` sait déjà traiter plusieurs `<Visual>`. Ce qui change est
la consigne :

- **Un post, une story, une slide, un écran de type « Visuel »** : un seul,
  comme aujourd'hui.
- **Un document** (flyer, affiche, menu, rapport, documentation, article) :
  jusqu'à trois par page, chacun avec au moins un quart de la hauteur, jamais
  deux de la même famille côte à côte.
- Fichiers : `VISUAL_ASKED_SECTION`, la ligne des briefs hôtes
  (`screenThemes.ts`), une règle de choix par format dans `families.ts`.
- Test : la section dit « un » pour les formats d'écran et « trois » pour les
  documents.

### Lot 4 — Sept nouveaux rendus

Un rendu change désormais le TRAIT, la TEXTURE et la typo des rôles, plus
seulement le fond. Il ne déplace toujours aucune boîte.

| Rendu | Ce qu'il change | Fond |
|---|---|---|
| `editorial` | Plus de boîtes : filets fins, grands numéros, titre en capitales serrées, une seule couleur d'accent | Celui de la page |
| `sketch` | Contours tracés à la main, hachures en remplissage, connecteurs tremblés | Celui de la page |
| `brutal` | Contours noirs épais, ombre pleine décalée, aplats francs | Celui de la page |
| `riso` | Deux encres en aplat, trame de points, léger décalage de repérage | Papier clair |
| `blueprint` | Trait clair sur fond bleu, grille, police à chasse fixe pour les détails | Imposé (bleu) |
| `paper` | Papier découpé : couches empilées et légèrement décalées, ombres franches, bords nets | Celui de la page |
| `chalk` | Craie sur ardoise : trait granuleux, remplissages hachurés | Imposé (ardoise) |

- **`sketch` sans bibliothèque** : un tracé tremblé déterministe (graine tirée
  du texte de l'élément) écrit dans le snippet. rough.js (MIT) ferait l'affaire,
  mais un fichier vendored de plus pour une fonction de trente lignes ne se
  justifie pas.
- `riso` et `blueprint` : textures en SVG en `data:` URL, jamais de
  `color-mix()` ni de couleur calculée (html2canvas plante dessus).
- `blueprint` impose son fond : proposé quand la demande ou la direction le
  justifie, jamais posé seul par `creativeLookFor`.
- `creativeLookFor` et `VISUAL_CREATIVE_SECTION` apprennent les nouveaux rendus.
- Écarté : **isométrique** (le texte serait incliné, donc illisible au
  contraste mesuré et non modifiable dans le .pptx). **Papier découpé** (couches décalées, ombres franches) et
  **tableau noir** (craie sur ardoise, fond imposé comme `blueprint`) font partie du lot (décision du 28/11).
- Tests : pour chaque rendu × chaque famille, aucune boîte déplacée (le test
  existant étendu), chaque texte mesuré sur sa surface réelle, rendu figé
  identique avec ou sans animation.

### Lot 5 — Compositions par famille

Aujourd'hui une famille = une composition. Un attribut `layout`, pris dans une
liste fermée par famille (`VISUAL_LAYOUTS`), la première valeur étant le dessin
actuel :

| Famille | Compositions |
|---|---|
| `steps` | `row`, `column`, `chevrons`, `circles` |
| `timeline` | `horizontal`, `vertical`, `alternating` |
| `stats` | `grid`, `hero` (un grand chiffre et des petits), `row` |
| `bars` | `bars`, `lollipop`, `dumbbell` (si deux valeurs) |
| `cycle` | `ring`, `arrows` |
| `card-grid` | `grid`, `bento` |
| `checklist` | `list`, `columns` |

Le reste des familles au fil des lots suivants. Changer de composition est un
attribut écrit aux offsets, sans modèle (G2). Le modèle peut en nommer une ;
« Visuel… » les montre en vignettes.

### Lot 6 — Décor libre

Le modèle peut ajouter des ornements par-dessus le schéma, sur tous les écrans.
C'est le seul dessin qu'il écrit, donc le seul endroit où G1 se desserre — et
ce qu'il protège est remplacé, pas retiré :

- **Un attribut `decor`** : du SVG dans un repère 0–100, sous les boîtes. Lu par
  le parseur, puis **filtré après le modèle** : éléments permis (`path`,
  `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `g`, dégradés),
  rien d'autre — ni `text`, ni `image`, ni `foreignObject`, ni `use`, ni
  `style`, ni `on*`, ni animation. Taille plafonnée (8 Ko, 80 éléments). Un
  décor refusé est retiré, avec un avis (Q1), jamais réparé.
- **La lisibilité reste mesurée** : la couche est découpée par un masque autour
  de chaque texte que la mise en page a placé (marge comprise). Un mot n'est
  donc jamais posé sur le décor, et le contraste mesuré reste vrai.
- **Couleurs** : celles du visuel (`colors`, `ink`, `ground`), à l'opacité de
  son choix.
- **Exports** : une seule image sous les formes dans le .pptx ; rien ne change
  pour les textes.
- Nouvel invariant **G5 — Le décor est une couche, jamais un contenu** (filtré
  après le modèle, masqué autour des textes, sans mot). G1 est réécrit pour dire
  ce qu'il permet désormais. EN + FR.
- La fiche du kit retire « never SVG » pour le décor seulement ; en Créatif,
  `VISUAL_CREATIVE_SECTION` l'encourage, ailleurs il reste discret.
- Tests : le filtre (corpus d'entrées hostiles), le masque couvre chaque texte,
  un décor absent redonne le rendu d'aujourd'hui.

### Lots 7 à 9 — Nouvelles familles

Chaque famille coûte : bornes, `FAMILY_USE`, mise en page, refus, tests
(min/max, mots longs, trois formats), miroir MCP, nom FR/EN, doc, exemple « Plein
Son » de la galerie. Classées par intention, à la façon du FT Visual
Vocabulary.

**Lot 7 — éditoriales (5)** : `hero-stat` (un chiffre géant annoté), `quote-stat`
(une citation et un chiffre), `big-list` (liste numérotée typographique),
`iceberg` (ce qui se voit, ce qui est caché), `target` (cible concentrique,
du cœur à la périphérie, avec un élément visé).

**Lot 8 — données (6)** : `waterfall` (comment on passe d'un total à un
autre), `slope` (deux dates, plusieurs séries), `bullet` (réel contre
objectif), `gauge` (un taux sur un cadran), `bubbles` (cercles empilés à
l'échelle), `sankey` (flux entre étapes, valeurs sur les `relations` — le plus
cher, en dernier). `lollipop` et `dumbbell` sont des compositions de `bars`
(lot 5), pas des familles.

**Lot 9 — structure (6)** : `swimlane` (qui fait quoi, dans quel ordre),
`hourglass` (on élargit, on resserre, on élargit), `puzzle` (pièces d'un
ensemble), `mountain` (parcours en relief vers un sommet), `spiral` (une
progression qui revient en montant), `heatmap` (grille de valeurs : risques,
calendrier).

Restent au relevé : organigramme distinct de `tree`, réseau, engrenages,
timeline circulaire, small multiples, nuage de mots, carte géographique.

### Lot 10 — Choisir la bonne famille

Le modèle prend `steps` ou `stats` par défaut ; 63 familles n'y changeraient
rien s'il continue.

- `FAMILY_USE` réécrit par intention (écart, classement, évolution, partie d'un
  tout, flux, hiérarchie, parcours), avec pour chaque famille ce qui la
  distingue de sa voisine la plus proche.
- Mesure sur les briefs du lot 0 : part de `steps`/`stats`/`bars` choisie
  avant et après.
- Non décidé : un choix par Jev comme le type d'écran en mode Auto. À rouvrir
  seulement si la mesure ne bouge pas.

### Réponses du 28/11 aux questions ouvertes

1. **Phosphor : oui.**
2. **Lot 4 : tout garder**, pour avoir plus de choix — les cinq rendus, plus
   **papier découpé** et **tableau noir**, qui ne sont plus repoussés. Seul
   l'isométrique reste écarté, pour la raison donnée au lot 4 (texte incliné).
3. **Décor : oui aussi sur les documents à imprimer.**

---

## État au 25/11/2026 — phase 1 livrée (non commitée)

Ce qui a été fait, et en quoi cela s'écarte du plan ci-dessous :

| Plan | Réalisé | Pourquoi l'écart |
|---|---|---|
| Un appel `visual` dédié qui rend un JSON (§5) | **Pas d'appel dédié** : le type d'écran `visual` force le kit, et la génération ordinaire écrit `<Visual family doc alternatives>` dans une `<Page>` | C'est le modèle de `<Scene3D preset>` et `<Ornament shape>` : on hérite gratuitement des versions, de la revue, des exports, des retouches, des verrous et du MCP (`create_design` avec le type `visual`). Le contenu reste une donnée lue par le parseur (G1, G2) |
| `layout.ts` pur côté TS + miroir dans le snippet (§4) | **La mise en page vit dans le snippet seul** (`snippets/Visual.ts`), testée en exécutant la chaîne même que l'aperçu reçoit | Une seule source au lieu de deux à tenir ensemble |
| `server/visuals/schema.js` (§4) | **Absent** | Le serveur n'a rien à valider tant qu'il n'y a pas d'outil `create_visual` (phase 3) |
| Couleurs jamais écrites par le modèle (G4 du §11) | Le modèle passe `colors`/`ink`/`ground` **de sa palette**, comme pour `<Ornament color>` ; chaque texte est ensuite mesuré et corrigé | Sans appel dédié, le thème n'a pas d'endroit où être attaché après coup ; la garantie tenue est la lisibilité, pas l'origine |
| 12 familles + `chart-*` | **14 familles** : les 12 + `bars` et `donut`, dessinés par le kit (pas d'appel aux `Charts`) | Barres en HTML → formes éditables dans le .pptx |
| Icônes Lucide | **Reporté** : les 76 icônes de `Icons.ts` | Dépendance + vendoring + épinglage : à décider avec la phase 2 |
| Corpus de 20 textes `bench/visuals/` | **Remplacé** par `Visual.test.ts` (14 familles × 3 formats × min/max × mots longs : 166 cas) | Aucune génération réelle n'a été lancée : **le choix de famille par un vrai modèle n'est pas mesuré** |

Fichiers : `lib/visuals/{families,read,numbers,check}.ts`,
`capabilities/snippets/Visual.ts`, `components/ScreenVisualDialog.tsx`,
`i18n/parts/visuals.ts`, `docs/visuals.md` (+ FR), invariants G1–G4.

Essais du 25/11/2026, dans l'application réelle (build de production, serveur
isolé, Edge piloté par Playwright), sur trois écrans écrits à la main comme un
modèle les écrirait :

- rendu dans l'aperçu sandboxé : 16:9 clair, carré sombre en cases pleines,
  portrait avec un `doc` tenu dans une `const` — sans erreur ;
- clic droit → « Visuel… » : propositions en tête, familles refusées grisées avec
  leur raison, passage étapes → cycle → frise écrit dans le code et rendu ;
- export « Tout en éléments séparés » de la frise : 19 formes, 18 zones de texte
  modifiables, 3 images (les liaisons) ;
- corrigé en route : comparaison suspendue au titre (centrée), chiffres clés en
  piliers pleine hauteur (cartes plafonnées et centrées).

**Phase 1 close.** Dernier essai : la requête EXACTE d'un écran « Visuel »
(`buildGenerationMessages`, celle que le moteur MCP « client » transmet) servie à
un agent Claude neuf, ignorant du test, sur quatre textes français (méthode,
bilan chiffré, pour/contre, histoire datée). Résultat : étapes, chiffres clés,
pour/contre, frise — aucun SVG maison, toutes les `alternatives` acceptées par
leur famille, aucun chiffre inventé (« 1 200 » reconnu), « barres » écarté à
raison sur des unités différentes ; rendu propre des quatre dans l'aperçu.
Ce n'est pas le fournisseur du compte : un autre modèle peut choisir moins bien.

Corrigé à la clôture : Muse ne tourne plus pour un visuel (avis affiché) ; la
famille quittée reste dans `alternatives` ; les nombres suivent la langue du
lecteur quand la page n'en déclare pas (« 92 % »).

Non vérifié : le .pptx ouvert dans PowerPoint et Canva (compté dans le fichier :
formes et zones de texte, images pour les seules liaisons).

## État au 26/11/2026 — les rendus

Après les captures d'AntV Infographic envoyées par l'utilisateur : un axe
`look` indépendant de la famille et de la variante — `flat`, `raised`, `block`
(fausse 3D CSS : faces du dessus et de côté, cylindres, sphères, route et
épingles), `glass`, `gradient`. Choisi par le modèle d'après la demande et la
direction, changé sans frais dans « Visuel… ». Le texte reste sur la face avant,
mesuré et modifiable ; les faces sortent en images dans le .pptx. Non fait : les
illustrations (montagnes, nuages) et l'isométrie vraie, qui demanderaient de
dessiner des scènes plutôt que des boîtes.

## État au 26/11/2026 — 44 familles

24 familles de plus, choisies d'après un relevé des catalogues de Napkin (aucun
publié), des SmartArt de PowerPoint (~150 dispositions), d'AntV Infographic (MIT,
30 structures, 276 modèles) et de Mermaid (32 types), et des galeries draw.io et
Miro. Aucun code repris : chaque mise en page est écrite ici.

- Processus : `snake`, `staircase`, `converging`, `diverging`, `equation`, `decision-tree`, `user-journey`
- Hiérarchie / structure : `fishbone`, `treemap`, `layers`
- Relations : `concept-map`, `force-field`, `quadrant-chart`
- Comparaison : `comparison-table`, `radar`
- Données : `columns`, `line`, `progress`, `pictogram`
- Listes : `card-grid`, `kanban`, `zigzag`
- Temps : `gantt`, `roadmap`

Le schéma gagne des POSITIONS (`x`, `y`, `start`, `end`, `total` sur un élément ;
`criteria`, `quadrants` sur le document), jamais vérifiées comme des chiffres, et
quatre conditions de famille (`relations`, `positions`, `scores`, `spans`).
Restent au relevé : Sankey, nuage de mots, carte géographique, couloirs, canvas,
RACI, engrenages, nid d'abeille.

## État au 25/11/2026 — phase 3 livrée

| Plan (§12, phase 3) | Réalisé |
|---|---|
| `create_visual` MCP | **`create_visual`** (écrivain : un texte → un visuel dans un NOUVEAU projet, sans questions, sans Muse ni images, `family` et `page_format` optionnels) et **`list_visual_families`** (lecture, dans `READ_TOOLS`). Familles en miroir dans `server/mcp/visual-families.js`, tenues par un test. Un projet existant : `add_screen` avec le type `visual` |
| .pptx natif par famille | **Partiel, et suffisant pour l'usage courant** : les liaisons droites sont des boîtes HTML, donc des formes dans le .pptx décomposé ; restent en images les courbes, les pointes de flèche et l'anneau. Le .pptx écrit directement en DrawingML (connecteurs reliés) n'est pas fait |
| Déclinaison campagne | **« Décliner dans un autre format »** depuis « Visuel… » : une copie à côté, `<Doc format>` réécrit, aucun modèle |
| Visuel → film | **Non fait** |

Restent : visuel → film, .pptx DrawingML, familles §3 restantes, icônes Lucide,
« illustrer un texte » par MCP (plusieurs visuels d'un coup).

## État au 25/11/2026 — phase 2 livrée

| Plan (§12, phase 2) | Réalisé |
|---|---|
| Vue « Illustrer un texte » | **Un panneau de l'inspecteur** (`IllustratePanel.tsx`), pas une vue à part : texte collé ou importé, découpé en blocs sans modèle (`textBlocks.ts` : titres en contexte, liste gardée avec sa phrase, fragments fusionnés), un bouton par bloc et « Illustrer tout ». Chaque visuel est un écran ordinaire ; il retient le **digest** de son bloc (`Screen.illustrates`), le texte est gardé sur le projet (`Project.illustration`) |
| Import MD/DOCX | **.txt, .md, .docx** lus dans le navigateur ; le .docx par le lecteur zip déjà présent (`zipRead.ts`), titres Word → `#`, listes → `-`. Aucune dépendance ajoutée. PDF : non (le texte se copie) |
| `<Visual>` dans les autres types | **Rapport, documentation, article, posts Instagram / LinkedIn / Facebook** (`VISUAL_HOST_THEMES`) : kit forcé, une ligne dans leur brief. La vérification des chiffres n'y tourne **pas** (leurs briefs demandent des chiffres inventés) — G3 précisé |
| Édition par phrase | **Rien à ajouter** : les passes d'édition reprennent `Screen.caps`, donc la fiche du kit ; décision consignée, pas de sixième passe |
| 30 familles | **20** : + liste à cocher, Venn, SWOT, avant/après, arbre, oignon. Les autres de la liste §3 restent pour plus tard |

Essais dans l'application (build de production, serveur isolé, Edge) : Venn et
arbre rendus dans l'aperçu ; panneau ouvert depuis « Créer aussi » et depuis le
rail de l'inspecteur ; texte gardé avec le projet ; bloc déjà illustré affiché
« Voir », les autres « Faire le visuel » ; un lancement sans clé échoue proprement
(401 → « Arrêté après 0 visuel(s) »). **Non essayé : une série complète de
générations réelles depuis le panneau** (aucune clé de fournisseur ici).

Reste pour une phase 3 : `create_visual` / « illustrer un texte » par MCP, .pptx
natif par famille, déclinaison campagne, visuel → film, et les familles
restantes (§3) ; icônes Lucide.

## 0. Décisions à prendre avant la phase 1

| Sujet | Proposition | Pourquoi |
|---|---|---|
| Nom dans l'interface | **« Visuel »** (EN « Visual ») | Le mot de Napkin, et celui qu'on emploie déjà pour un post |
| Où ça vit | **Un type d'écran** d'abord, le mode « Illustrer un texte » en phase 2 | Le type d'écran réutilise tout le canevas, les versions, la revue et les exports ; le mode document est une vue nouvelle |
| Ce que le modèle écrit | **Un document JSON validé**, jamais le dessin | C'est la règle fondatrice des films (`timeline.ts`), et ce qui rend le changement de famille gratuit |
| Familles en v1 | **12**, puis 30 | Douze suffisent à couvrir ~80 % des textes d'affaires (liste au §3) ; chaque famille est un composant écrit et testé à la main |
| Icônes | **Lucide (ISC)**, sous-ensemble vendu et épinglé | 76 icônes aujourd'hui dans `Icons.ts`, il en faut plusieurs centaines ; ISC est compatible AGPL et un `.svg` par icône se découpe bien |
| « Effects » de Napkin (visuel → image aquarelle, origami…) | **Hors périmètre** | C'est une génération d'image qui détruit l'édition ; à rouvrir seulement sur demande |

## 1. Ce que fait Napkin, en bref

- **Parcours** : texte collé ou importé (PDF, DOCX, PPT, MD) → l'éditeur est un
  DOCUMENT → sur un bloc ou une sélection, « Générer un visuel » → une liste de
  propositions → on en choisit une, puis un style → le visuel s'insère sous le
  texte. Aucune consigne à écrire ; ≈ 1 crédit par mot sélectionné.
- **Moteur** (déduit, non publié) : un catalogue fermé de mises en page
  nommées (« plus de 30 catégories »), qu'un modèle remplit après avoir extrait
  la structure du texte ; 25 styles et une « marque » appliqués comme une couche
  séparée. Indices dans l'API : un `visual_id` réutilisable, `visual_query` qui
  « guide sans garantir », des avertissements `not_enough_visuals`.
- **Édition** : vectorielle, élément par élément (texte, icône, couleurs hex,
  formes, connecteurs), gratuite. Brand Studio : couleurs (extraites d'un logo),
  fond, trois polices.
- **Exports** : PNG, SVG, PDF, PPT (texte et formes éditables, images figées),
  Google Slides. API asynchrone (`POST /v1/visual`, 1–4 visuels, `style_id`,
  `orientation`, `color_mode`) et **serveur MCP officiel** (`create_visual`,
  `get_visual`, `list_styles`).
- **Faiblesses rapportées** : rendu générique et répétitif ; une prose dense
  donne un visuel vague ; **chiffres altérés** (leur aide demande de les
  relire) ; pas de changement de type à contenu constant documenté (on
  régénère) ; peu d'intégrations.

Ce sont ces faiblesses que la conception ci-dessous vise d'abord.

## 2. Le principe : un catalogue fermé, un schéma commun

```
texte ──► appel 'visual' (1 seul) ──► VisualDoc (zod, .strict())
                                     │  contenu : titre, items[], relations
                                     │  propositions : 3–4 familles classées
                                     ▼
          <Visual family="cycle" doc={…} />   ← composant écrit à la main
                                     │  couleurs : direction / marque du projet
                                     │  mesures : débordement, contraste
                                     ▼
          écran Mocky ordinaire ──► versions, revue, exports, MCP
```

Trois règles, empruntées à ce qui a déjà marché ailleurs dans Mocky :

1. **Le modèle choisit et remplit, il ne dessine jamais** (comme les films,
   `CLAUDE.md` « Video export », règle 7). Un nom pris dans une énumération
   fermée ne coûte rien en sécurité ni en qualité ; un `<svg>` libre est la
   source du rendu « générique » reproché à tout le monde.
2. **Un seul schéma de CONTENU pour toutes les familles.** Une famille est une
   façon de dessiner le même contenu. Passer de « cycle » à « timeline » est
   donc un changement de prop, sans appel au modèle — ce que Napkin ne fait pas.
   Une famille qui exige une forme de contenu (une matrice 2×2 veut deux axes)
   le dit par un prédicat `accepts(doc)`, et le sélecteur grise ce qu'elle
   refuse en nommant la raison.
3. **Les couleurs ne viennent jamais du modèle.** Elles sont lues dans la
   direction du projet et sa marque (`DesignConfig.brands`), comme `theme` est
   attaché par le serveur à un film après validation (règle 9). Le modèle ne
   voit ni hex ni police.

## 3. Le schéma et les familles

### Schéma (`src/lib/visuals/schema.ts`)

```ts
VisualDoc = {
  title?: line(80)
  subtitle?: line(140)
  items: Item[1..12]           // borné : au-delà, aucune famille ne reste lisible
  relations?: { from, to, label?: line(30) }[]   // pour flux, carte, réseau
  axes?: { x: line(30), y: line(30) }            // pour matrice, positionnement
  source?: line(120)           // « Source : … » sous un graphique
}
Item = {
  id: string
  label: line(40)
  detail?: line(160)
  icon?: IconName              // énumération fermée (Lucide vendu)
  value?: { n: number, unit?: line(8) }   // un nombre DU TEXTE, vérifié (§6)
  children?: Item[0..6]        // pour arbre, carte mentale, pyramide détaillée
  emphasis?: boolean           // un seul par document
}
Proposals = { family: Family, why: line(80) }[1..4]
```

Les bornes sont lues dans le schéma par le prompt, comme `signature()` le fait
pour `compose.js` : jamais de nombre recopié à la main dans une consigne.

### Familles v1 (12)

| Famille | Pour | Accepte |
|---|---|---|
| `steps` | Un processus linéaire | 2–8 items |
| `cycle` | Un processus qui boucle | 3–8 items |
| `timeline` | Des dates ou des étapes datées | 2–10 items |
| `funnel` | Une réduction successive | 3–6 items, valeurs décroissantes si présentes |
| `pyramid` | Une hiérarchie, une fondation | 3–6 items |
| `comparison` | Deux ou trois options côte à côte | 2–3 items avec `children` |
| `pros-cons` | Avantages / inconvénients | exactement 2 items avec `children` |
| `matrix` | Une grille 2×2 | 4 items + `axes` |
| `hub` | Un centre et ses satellites | 1 `emphasis` + 3–8 items |
| `mindmap` | Une idée et ses branches | items avec `children` |
| `flow` | Des décisions et des chemins | `relations` |
| `stats` | Des chiffres clés | 2–6 items, tous avec `value` |

Les graphiques de données (`bar`, `line`, `donut`) existent déjà dans
`snippets/Charts.ts` (5 composants) : en v1 ils deviennent des familles
`chart-*` qui les enveloppent, et réclament `value` sur chaque item.

V2 (vers 30) : `venn`, `quadrant-icons`, `roadmap` (couloirs), `org`, `tree`,
`table`, `before-after`, `iceberg`, `onion` (cercles concentriques), `gauge`,
`progress`, `quote-card`, `checklist`, `swot`, `kanban-mini`, `map-pins`
(sans carte réelle), `layers`, `bridge`.

Chaque famille a des **variantes de forme** (cartes, pastilles, ligne,
contour) — c'est la réponse au « tout se ressemble » : la variété vient de
famille × variante × direction du projet, pas d'un modèle qui improvise.

## 4. Fichiers proposés

```
src/lib/visuals/schema.ts        VisualDoc, Family, bornes, accepts() par famille
src/lib/visuals/families.ts      le catalogue : id, variantes, prédicats, phrase pour la carte du modèle
src/lib/visuals/layout.ts        la géométrie PURE de chaque famille (boîtes, ancres, connecteurs) — testable sans DOM
src/lib/visuals/theme.ts         direction/marque → rôles de couleur (fond, encre, accent, surfaces), contraste mesuré
src/lib/visuals/numbers.ts       vérification des chiffres contre le texte source (§6)
src/lib/visuals/generate.ts      l'appel 'visual' : prompt, extraction JSON, validation, un nouvel essai sur refus
src/lib/capabilities/snippets/Visual.ts   le composant <Visual> pour l'iframe (lit layout.ts sérialisé, comme Ornament)
src/lib/capabilities/snippets/IconsLucide.ts  ou extension de Icons.ts — décision au §0
src/components/VisualPicker.tsx  les 3–4 propositions, le sélecteur de famille et de variante
server/visuals/schema.js         miroir Node du schéma (pour le MCP), tenu par un corpus commun
```

Le partage entre `layout.ts` (TS) et le snippet (chaîne injectée) suit le
modèle d'`Ornament`/`ShapeFrame` : le catalogue est la seule source, le snippet
le reçoit en JSON. Un **troisième** miroir à la main (`server/visuals/schema.js`)
n'est acceptable que tenu par un test de corpus, comme `timeline.test.js`.

## 5. La génération

- **Un appel**, purpose `visual` — à ajouter dans `PURPOSES`
  (`server/admin/activity.js`), `COUNTED_PURPOSES` (`server/plan.js`) et
  `dashboard.action.*`.
- Entrée : le texte de la personne, en DONNÉE dans le tour utilisateur (Q5),
  plus l'orientation voulue (`square`, `landscape`, `portrait`, `auto`) et le
  niveau de détail (`summary`, `detailed`).
- Sortie : un `VisualDoc` + 1 à 4 `Proposals`. Les propositions sont toutes
  rendues immédiatement : ce ne sont que des props sur le même document.
- Refus du schéma → **un** nouvel essai avec l'erreur nommée, puis
  dégradation : la famille la plus permissive (`steps`) sur ce qui a validé,
  avec une notice (Q1). Jamais de boucle.
- Muse éteint : rien ne change ailleurs (M1). Muse allumé : la direction du
  dossier fournit le thème ; le dossier n'est pas lancé pour un visuel seul
  (coût disproportionné), à rediscuter.
- Le planner et Motion Ultra ne tournent pas pour un écran « Visuel ».

## 6. Ce qui est vérifié sans modèle

1. **Les chiffres.** Tout `value.n` doit apparaître dans le texte source, aux
   formats près (`1 200`, `1,2 k`, `12 %` / `0,12`). Un chiffre introuvable est
   signalé sur l'élément et **jamais affiché comme une donnée** : l'item reste,
   sa valeur est retirée, la notice le dit. C'est la faiblesse de Napkin
   transformée en garantie.
2. **Le débordement.** `layout.ts` calcule les boîtes ; le texte est mesuré
   dans la frame (même mécanique que `measureOverflowIn`) et la taille de type
   est descendue par famille jusqu'à un plancher, puis l'item est tronqué au
   `detail` (jamais au `label`). Les règles des films valent ici aussi : un mot
   n'est jamais coupé en deux (`wordCeiling`), un rôle inférieur n'est jamais
   aussi grand qu'un rôle supérieur.
3. **Le contraste.** Chaque rôle de texte est mesuré contre la surface où il
   est peint (4,5 / 3), avec réparation par les couleurs du thème avant le noir
   ou le blanc — le principe de `legibleOn`.
4. **L'invention.** Un `pros-cons` dont aucun item n'a d'appui dans le texte
   (TechCrunch a vu Napkin inventer des pour/contre) : avertissement, pas de
   refus. Mesure par recouvrement lexical, à calibrer sur un corpus.

## 7. L'édition sans modèle

- **Changer de famille / de variante / d'orientation** : un changement de
  props, écrit aux offsets du parseur (I1), `previousCode` pour Revenir.
- **Modifier un texte** : `sourceText.ts` et le mécanisme de `fillFields`
  s'appliquent tels quels, puisque le contenu est un littéral dans le code.
- **Réordonner, ajouter, supprimer un item** : réécriture du littéral `doc`,
  pas de `planMove` (les items ne sont pas des éléments JSX distincts).
- **Changer une icône** : sélecteur avec recherche dans l'énumération.
- **Verrous** : `data-mocky-lock` sur `<Visual>` empêche toute passe de le
  réécrire, comme ailleurs.
- **Modifier par une phrase** (« ajoute une étape ») : passe `edit` ordinaire,
  à laquelle on demande de rendre un `VisualDoc`, pas du code. À trancher : un
  sixième passage de correction séparé, ou une branche de `editComponent`.

## 8. Les points d'entrée

1. **Phase 1 — type d'écran `visual`** dans `SCREEN_THEMES`, avec
   `document: { page: … }` sur les formats existants (`social-square`,
   `social-landscape`, `social-portrait`, `slides`) plus un fond transparent à
   l'export. Le composeur reçoit le texte ; la réponse est l'écran plus le
   sélecteur de propositions.
2. **Phase 2 — « Illustrer un texte »** : une vue document (texte à gauche ou
   en colonne, un bouton par paragraphe ou sélection), dont chaque visuel est
   un écran du projet. Import par `pdfImport.ts` (existe), MD et DOCX à
   ajouter. C'est la reprise directe de l'interface de Napkin.
3. **Phase 2 — dans les autres écrans** : `<Visual>` devient un pack proposé
   à la génération des types `report`, `documentation`, `article`, `slides`,
   `instagram`, `linkedin`. Le modèle écrit alors `<Visual family doc>` dans
   sa page ; la vérification des chiffres s'applique sur le prompt.
4. **Phase 3 — campagne et film** : un visuel décliné aux formats d'une
   campagne (même `VisualDoc`, orientation par format) ; un visuel transformé
   en film `composed` (mapping famille → blocs existants, `stats` → `counter`,
   `timeline` → séquence de scènes).

## 9. Les exports

| Format | État | À faire |
|---|---|---|
| PNG, PDF | Existe | Fond transparent en option |
| SVG | Existe en calques (`docExport/layers.ts`) | Un SVG « propre » d'un seul visuel, texte en `<text>` |
| .pptx « image sous les mots » | Existe | Rien |
| .pptx « tout en éléments séparés » | Existe (`decompose.ts`) | **Un `<svg>` y devient une image.** Soit les familles dessinent boîtes et pastilles en HTML (déjà décomposées en formes) et gardent le SVG pour les seuls connecteurs ; soit `decompose.ts` apprend les chemins SVG simples → `custGeom`. Première option en v1 |
| .pptx natif par famille | — | Phase 3 : écrire chaque famille directement en formes DrawingML depuis `layout.ts` (connecteurs reliés, groupes), sans passer par la page. C'est ce qui battrait Napkin sur PowerPoint |
| Google Slides | — | Pas prévu : le .pptx s'importe |

## 10. MCP

Un outil `create_visual` (écrivain, pas dans `READ_TOOLS`, X9) : `text`,
`project?`, `families?` (1–4), `orientation?`, `detail?`, `brand?`. Il passe
par le runner comme `create_design`, avec un job `visual`. Un outil
`list_visual_families` en lecture. Le guide (`server/mcp/guide.js`) et les
prompts reçoivent un paragraphe. Pas de `style_id` : le style d'un visuel
Mocky est celui du projet, c'est la différence assumée avec Napkin.

## 11. Invariants proposés (série G)

À écrire dans `docs/architecture/invariants.md` (+ `docs/fr/`) quand la phase 1
est livrée, chacun avec le bug qu'il évite :

- **G1 — Le modèle ne dessine pas un visuel.** Il rend un `VisualDoc` validé
  `.strict()` ; tout `<svg>` libre dans un écran `visual` est retiré.
- **G2 — Le contenu ne dépend pas de la famille.** Changer de famille ne
  déclenche aucun appel et ne perd aucun champ ; une famille qui ne peut pas
  afficher un champ le dit.
- **G3 — Un chiffre affiché est un chiffre du texte.** Sinon il n'est pas
  affiché comme donnée.
- **G4 — Les couleurs d'un visuel sont celles du projet**, mesurées ; le
  modèle n'en écrit aucune.
- **G5 — Un visuel s'exporte éditable** : en .pptx « éléments séparés », chaque
  boîte et chaque texte d'un visuel est une forme, pas une image.

## 12. Phases

| Phase | Contenu | Fini quand |
|---|---|---|
| **1** | Schéma + miroir Node ; 12 familles + `chart-*` ; `<Visual>` ; type d'écran `visual` ; appel `visual` ; sélecteur (propositions, famille, variante, orientation) ; vérification des chiffres ; contraste ; icônes Lucide ; exports existants avec familles en HTML | Un corpus de 20 textes (`bench/visuals/`) donne pour chacun ≥ 2 propositions lisibles, zéro chiffre inventé affiché, zéro débordement mesuré, .pptx décomposé sans image sauf connecteurs |
| **2** | Vue « Illustrer un texte » ; import MD/DOCX ; `<Visual>` dans les autres types ; édition par phrase ; 30 familles | Un article de 1 500 mots illustré paragraphe par paragraphe, sans consigne |
| **3** | `create_visual` MCP ; .pptx natif par famille ; déclinaison campagne ; visuel → film | Un visuel créé depuis Claude par MCP s'ouvre dans PowerPoint avec ses connecteurs reliés |

## 13. Tests

- `schema.test.ts` + `server/visuals/schema.test.js` : un corpus, deux
  implémentations, réponses identiques (défauts compris).
- `layout.test.ts` : pour chaque famille, sur des documents extrêmes (1 item,
  12 items, libellés longs, un mot de 30 lettres), aucune boîte ne sort du
  cadre, aucune ne se chevauche, et le contenu remplit au moins une part
  donnée du cadre (le « petit objet dans un grand vide » des films).
- `numbers.test.ts` : formats FR/EN, pourcentages, milliers, unités, chiffres
  en toutes lettres (non reconnus en v1, documenté).
- `families.test.ts` : chaque famille a sa phrase FR et EN dans
  `src/i18n/parts/`, chaque prédicat `accepts` refuse au moins un document.
- Contraste : balayage de toutes les familles × variantes sur une douzaine de
  directions réelles, comme `composition.test.js`.
- Exports : `decompose` sur un écran par famille, nombre d'images résiduelles
  borné.

## 14. Documentation

`docs/visuals.md` + `docs/fr/visuals.md` (avec `source_hash` tamponné),
entrée dans `docs/documents.md` (« Les types »), `docs/mcp.md` en phase 3,
`CHANGELOG.md`, section dans `CLAUDE.md` une fois les pièges connus — pas
avant.

## 15. Risques et questions ouvertes

- **Rendu générique.** Le catalogue fermé produit, par construction, des
  formes connues. Contrepoids : la direction du projet, les variantes, et des
  familles dessinées avec soin. À juger sur le corpus, pas sur un exemple.
- **Textes denses.** Napkin rate la prose dense ; nous aussi a priori. Piste :
  demander au modèle un résumé en items AVANT la famille (même appel), et
  afficher ce résumé pour correction.
- **Coût des icônes.** Quelques centaines de SVG dans le prelude de chaque
  écran `visual` : ne charger que les icônes nommées par le document, comme
  `fontFaceCssFor` ne déclare que les polices nommées.
- **Édition par phrase** : sixième passage ou branche d'`editComponent` (§7).
- **Muse** : lancer ou non le dossier pour un visuel seul (§5).
- **Nom de la série d'invariants** : G est libre à ce jour, à confirmer.
