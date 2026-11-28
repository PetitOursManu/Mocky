# Cadrage — donner au modèle une vraie liberté créative

> Document de départ pour une conversation dédiée. Il ne décide rien : il pose
> la demande, le tri proposé et les questions à trancher avec l'utilisateur.
> **Aucun code avant que l'utilisateur ait validé le tri et le plan.**

## La demande

L'utilisateur, le 2026-11-28, après une série d'essais :

> « Mocky se heurte toujours au même souci de créativité, et ce n'est pas
> suffisant. […] À l'heure actuelle Mocky utilise des objets présents en interne
> pour une question de sécurité de code… mais c'est aussi ce qui le limite trop
> et qui l'empêche d'être toujours à jour. J'aimerais qu'on réfléchisse à un
> moyen de changer cela et de permettre une bien plus large liberté au LLM pour
> être créatif, en enlevant certaines sécurités/invariants. »

Ce qu'il a vu concrètement : des pages de tarifs aux éléments qui se
chevauchent, des schémas « PowerPoint », des films Motion pauvres ou couverts
de texte. Le modèle sait faire mieux, mais on lui interdit d'écrire ce qui
sortirait de nos catalogues.

## Où la créativité est plafonnée aujourd'hui

Tout ce qu'un écran peut faire d'animé, de 3D ou de graphique passe par un
**catalogue fermé** que le modèle *nomme* sans jamais le *décrire* :

| Plafond | Où | Règle qui l'impose |
|---|---|---|
| Animations | `<Animated preset>`, kit `animate` | prompt de génération |
| 3D | `<Scene3D preset>` (10 scènes), `stripForbiddenMotion` retire `import … from 'three'` et `motion` (`src/lib/stripMotion.ts`) | CLAUDE.md « 3D in a generated page » |
| Effets Motion Ultra | classes `u-*`, `<Backdrop>`, **pas de `<style>` libre** | U2 |
| Schémas | `<Visual family>` (46 familles), le modèle ne dessine jamais | G1, `VISUAL_ASKED_SECTION` (« never boxes, arrows, SVG ») |
| Formes d'image | `<ShapeFrame>` (73 formes) | CLAUDE.md « Pictures in a shape » |
| Films | JSON validé, blocs fermés, jamais de code Remotion | règle fondatrice de `docs/video-export.md` |
| Ajouts du modèle | Créations (`lib/creations`) : vérif. AST refus par défaut + relecture isolée | A1–A4 |
| Bibliothèques | uniquement `public/vendor/` (React, Tailwind 3, daisyUI, Motion, three, html2canvas, Babel, Tegaki), épinglées par hash | I3 |

## Le tri proposé : le mur et le filet

C'est la formule d'A4 (« Rules are a net, the sandbox is the wall »), étendue à
tout Mocky. **À faire valider en premier par l'utilisateur.**

### Le mur — on n'y touche pas

Ce qui protège le compte, les clés et le serveur. Ces règles ne limitent pas la
créativité : elles limitent ce qu'un code malveillant peut atteindre.

- **I2** — iframe sandboxée `allow-scripts` sans `allow-same-origin`, aucun cadre
  avec les deux drapeaux (capture comprise). C'est ce qui rend *acceptable* de
  laisser le modèle écrire n'importe quel JS.
- **CSP du srcDoc** — `connect-src 'none'` (aucune exfiltration), scripts
  seulement depuis l'origine de Mocky.
- **I3, volet intégrité** — pas de script tiers chargé depuis un CDN au rendu.
  (Le volet « catalogue court » est négociable, voir plus bas.)
- **M4 / Q5 / A2** — un contenu récupéré ou jugé est une donnée, jamais une
  instruction.
- **Garde SSRF**, X6 (le navigateur du runner), X1–X9, D1–D6, F1–F4, I9, I10,
  M2, V4–V5 : comptes, secrets, facturation, confidentialité.
- **Code exécuté côté serveur** : le worker vidéo et le runner MCP. La règle
  « le modèle n'écrit jamais de code Remotion » est ici une règle de *sécurité*
  (le rendu tourne sur le serveur), pas seulement de qualité. À garder telle
  quelle, ou à n'assouplir que dans un bac à sable serveur dédié.

### Le filet — négociable

Règles de qualité et de cohérence. Elles existent toutes à cause d'un vrai bug,
**il faut donc remplacer ce qu'elles protègent, pas seulement les retirer** :

- **U2, pas de `<style>`/`@keyframes`** — protège les trois chemins figés
  (`prefers-reduced-motion`, « Figé » `u-still`, capture `u-capture`) et
  html2canvas, qui plante sur une couleur calculée.
- **Presets 3D + `stripForbiddenMotion`** — protège le budget de contextes
  WebGL (~16 par processus, le plus ancien meurt en silence ; `GL_BUDGET` = 4
  côté canevas, un seul vivant par page), les captures (html2canvas copie un
  canvas WebGL vide), le cadrage (objets coupés).
- **G1, le modèle ne dessine pas un schéma** — protège la mesure (planchers de
  taille, contraste), la décomposition .pptx éditable (boîtes HTML, pas SVG),
  la cohérence d'une famille à l'autre.
- **ShapeFrame, catalogues fermés** — protège les exports (PSD/SVG/.pptx lisent
  `data-mocky-frame`).
- **Créations A1–A3** — la relecture qui échoue fermée, la grammaire « données
  plutôt que code ».
- **I3, volet catalogue** — une bibliothèque ajoutée coûte un fichier vendored,
  un hash, une ligne de `VENDOR.md`. C'est ce qui empêche « d'être à jour ».
- **Q2, `policy.js`** — règles de détection ignorées.

## Pistes à discuter

Ce ne sont pas des décisions, ce sont des directions à comparer.

1. **Un mode « Libre » par projet**, à côté de Créatif, désactivé par défaut
   (même logique que M1/U1 : désactivé, le chemin reste identique octet pour
   octet). Dans ce mode, le modèle peut écrire du CSS, des `@keyframes`, du SVG,
   du canvas, importer `three` et `motion` directement. Les catalogues restent
   des **raccourcis proposés**, plus des murs.
2. **Remplacer les règles sur la source par des garanties à l'exécution**, dans
   la frame. C'est la condition pour que la piste 1 ne réintroduise pas les bugs
   d'origine :
   - un **contrat « figé » injecté** par Mocky et non par le modèle : feuille
     globale sous `[data-mocky-still]` / `prefers-reduced-motion` qui met les
     animations et transitions à leur état final, un `requestAnimationFrame`
     gelé, des vidéos en pause ;
   - un **arbitre WebGL dans la frame** (en enveloppant `getContext`) au lieu de
     faire confiance aux presets : le budget est appliqué à n'importe quel
     canvas, écrit par n'importe qui ;
   - une **capture qui ne dépend plus d'html2canvas** pour un écran Libre :
     capture native (le runner a déjà Chromium, Playwright `screenshot`) ou
     `drawImage` d'un canvas préservé. À mesurer : coût et latence ;
   - des **mesures après rendu** (débordements, chevauchements, contraste sur les
     pixels, texte coupé), réutilisant `measureOverflowIn`, le pré-export et la
     passe qualité. La passe Polish devient le filet visible.
3. **Un catalogue de bibliothèques plus large et à jour, sans CDN.** Une *import
   map* dans la frame qui associe des noms nus (`gsap`, `d3`, `lottie-web`,
   `lenis`, `ogl`, `rough.js`…) à des bundles ESM sous `/vendor/`, générés par
   un script `vendor:update` qui recalcule les hash. On garde l'intégrité d'I3,
   on supprime le coût manuel. **À vérifier pour chaque bibliothèque : la licence
   compatible AGPL-3.0** (GSAP a une licence propre, non OSI : à exclure ou à
   faire trancher ; d3 ISC, lottie-web MIT, rough.js MIT…). Les snippets exportés
   restent du code Mocky ou sous licence permissive (`NOTICE`).
4. **Créations élargies** : aujourd'hui, le modèle ne fait que ce qui manque, puis
   c'est relu. En mode Libre, on peut garder la relecture fermée pour ce qui est
   *réutilisé* (bibliothèque du compte), mais ne plus l'exiger pour le code d'un
   seul écran, qui tourne déjà sous I2 comme n'importe quel écran.
5. **Films** : garder la règle fondatrice côté serveur. Pistes compatibles : plus
   de blocs, des paramètres plus riches, ou un rendu de « scènes libres » dans
   l'iframe du navigateur (sous I2) enregistré côté client. À explorer
   séparément si l'utilisateur le veut.

## Ce qui casse si on retire sans remplacer

À relire dans `docs/architecture/invariants.md` et dans CLAUDE.md avant de
proposer quoi que ce soit :

- les vignettes et exports vides ou plantés (html2canvas, canvas WebGL copié
  vide, `computed colour`) ;
- « Figé », reduced motion et captures qui bougent encore ;
- des écrans du canevas dont la 3D meurt parce qu'un autre a pris le contexte ;
- les exports .pptx/PSD qui ne retrouvent plus les cadres, les schémas qui ne
  sont plus éditables ;
- des passes (Polish, Audit fix, Responsive, Fit, `keepLocks`, U5) qui défont
  ou cassent du code qu'elles ne reconnaissent plus ;
- le comportement byte-identical quand l'option est désactivée (M1, U1, V7…).

## Questions à poser à l'utilisateur

1. Le tri mur/filet ci-dessus lui convient-il ? Y a-t-il une règle du « mur »
   qu'il veut quand même rouvrir ?
2. Mode Libre opt-in par projet, ou nouveau comportement par défaut ?
3. Qui a accès : tous les comptes, standard seulement, admin d'abord pour tester ?
4. Accepte-t-il qu'une vignette ou un export d'écran Libre soit parfois moins
   fidèle (la capture), ou faut-il une capture native dès le départ ?
5. Quelles bibliothèques veut-il en priorité ? « À jour » veut-il dire une mise à
   jour automatique régulière, ou un script qu'on lance à la main ?
6. Les films Motion entrent-ils dans ce chantier, ou restent-ils à part ?

## Ce que la nouvelle conversation doit produire

1. Lire `docs/architecture/invariants.md`, `docs/adr/001-muse.md`, CLAUDE.md
   (sections 3D, Motion Ultra, Visuals, Creations) et `src/lib/stripMotion.ts`.
2. Confirmer ou corriger le tri avec l'utilisateur.
3. Écrire un ADR (`docs/adr/002-liberte-creative.md` + miroir `docs/fr/`) et un
   plan par phases (`plans/liberte-creative.md` remplacé par le plan), avec pour
   chaque règle du filet : retirée, assouplie ou remplacée, et par quoi.
4. Proposer une première phase petite et mesurable (par ex. le contrat « figé »
   injecté + `<style>` libre en mode Libre), avec un banc d'essai : les mêmes
   briefs générés avant/après (`bench/briefs/`), comparés sur capture.
