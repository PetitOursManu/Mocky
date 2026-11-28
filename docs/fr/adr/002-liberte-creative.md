---
source_hash: eec381abf763
---

# ADR 002 — Liberté créative : le mur et le filet

:::why
Mocky a tenu le modèle dans des catalogues fermés pour de bonnes raisons — chacune est un bug qui a eu lieu — et ces mêmes catalogues sont aujourd’hui ce qui rend ses pages semblables et les fait vieillir. Ce document dit lesquelles de ces règles protègent le compte, les clés et le serveur, et restent ; lesquelles ne protègent que la qualité et peuvent être remplacées par des garanties qui tiennent à l’exécution ; et dans quel ordre. Écrit avant tout code, pour que l’échange soit décidé une fois et non redécouvert écran par écran.
:::

- **Statut :** Accepté — pas encore réalisé (phases au §6, suivies dans `plans/liberte-creative.md`)
- **Date :** 2026-11-28
- **En lien avec :** les invariants I2, I3, U2, A1–A4, G1, G5 ; `src/lib/stripMotion.ts` ; `snippets/Scene3D.ts` ; `lib/creations` ; `docs/video-export.md`
- **À l’origine :** l’utilisateur, le 2026-11-28 : Mocky « se heurte toujours au même souci de créativité », parce que les objets internes gardés « pour une question de sécurité de code » sont aussi « ce qui le limite trop et qui l’empêche d’être toujours à jour ».

## 1. Contexte

:::why
Il faut nommer les plafonds un par un, parce que chacun a été posé pour une raison à lui et que chacun sera levé, gardé ou remplacé selon ses propres termes.
:::

Tout ce qu’un écran peut faire d’animé, de 3D ou de dessiné passe par un catalogue fermé que le modèle **nomme** sans jamais le **décrire** :

| Plafond | Où | Règle qui l’impose |
|---|---|---|
| Animations | `<Animated preset>`, le kit `animate` | le prompt de génération |
| 3D | `<Scene3D preset>` (dix scènes) ; `stripForbiddenMotion` retire `import … from 'three'` et `motion` | CLAUDE.md, « 3D in a generated page » |
| Effets Motion Ultra | les classes `u-*`, `<Backdrop>`, pas de `<style>` libre | U2 |
| Schémas | `<Visual family>`, le modèle ne dessine pas (sauf le décor) | G1, G5 |
| Formes d’image | `<ShapeFrame>`, 73 formes | CLAUDE.md, « Pictures in a shape » |
| Films | un document JSON validé, des blocs fermés, jamais de code Remotion | `docs/video-export.md`, la règle fondatrice |
| Ajouts du modèle | les créations : vérification qui refuse par défaut, relecture isolée | A1–A4 |
| Bibliothèques | seulement `public/vendor/`, épinglées par empreinte, ajoutées à la main | I3 |

Ce que l’utilisateur a vu : des pages qui font « généré », des effets qu’on ne pouvait pas demander, des schémas « PowerPoint » (traités depuis par le plan des visuels), des films pauvres ou couverts de texte.

## 2. Le mur et le filet

:::why
A4 le disait déjà pour les créations — « les règles sont un filet, le bac à sable est le mur ». L’étendre à tout le produit est ce qui permet de déplacer la plupart des règles sans toucher à celles qui tiennent un inconnu dehors.
:::

**Le mur — inchangé.** Ces règles ne limitent pas la créativité ; elles limitent ce qu’un code hostile peut atteindre.

- **I2** : l’aperçu est une iframe `allow-scripts`, jamais `allow-same-origin` ; aucun cadre n’a les deux, captures comprises.
- **La CSP du srcDoc** : `connect-src 'none'` (rien ne sort), des scripts seulement depuis l’origine de Mocky.
- **I3, volet intégrité** : aucun script venu d’un CDN au rendu. Chaque bibliothèque est un fichier local, épinglé.
- **M4 / Q5 / A2** : un contenu récupéré ou jugé est une donnée, jamais une instruction.
- La garde SSRF, X1–X9, D1–D6, F1–F4, I9, I10, M2, V4–V5 : comptes, secrets, facturation, confidentialité.
- **Aucun code écrit par le modèle ne tourne avec les droits du serveur.** Cette règle remplace « le modèle n’écrit jamais de code Remotion » : l’utilisateur a choisi de rouvrir les films (§4, D6), et ils se rouvrent dans un bac à sable dédié du worker de rendu, derrière le même mur que l’aperçu, ou pas du tout.

**Le filet — négociable, en mode Libre.** Des règles de qualité et de cohérence. Chacune existe à cause d’un vrai bug, donc chacune est **remplacée par ce qui protège la même chose**, jamais simplement retirée :

| Règle | Ce qu’elle protégeait | Ce qui la remplace en mode Libre |
|---|---|---|
| U2, pas de `<style>` ni de `@keyframes` | les trois chemins figés (mouvement réduit, « Sans animation », la coque de capture) | un contrat « figé » injecté (D2) |
| Presets `<Scene3D>`, `stripForbiddenMotion` | le budget de contextes WebGL (~16 par processus, le plus ancien meurt en silence) | un arbitre dans la frame (D3) |
| Capture par html2canvas seule | les vignettes et les exports | acceptée moins fidèle d’abord, puis capture native (D4) |
| Catalogues de formes, d’effets, de scènes | la cohérence, les lecteurs des exports | gardés comme **suggestions** : le modèle s’en sert ou écrit les siens |
| I3, volet « catalogue court » | le coût d’une bibliothèque ajoutée à la main | un ensemble généré, épinglé, à licence vérifiée, derrière une import map (D5) |
| A1–A3 pour le code d’un seul écran | la réutilisation sans relecture | la relecture reste pour ce qui est RÉUTILISÉ ; le code propre à un écran tourne sous I2 comme tout écran |

## 3. Qui y a accès

:::why
« Activé par défaut » et « l’administrateur d’abord » tirent dans deux sens ; la liste d’accès est ce qui les réconcilie sans second interrupteur.
:::

- **Le mode Libre est un réglage du projet, activé par défaut** pour les comptes qui y ont accès — le choix de l’utilisateur.
- **L’accès est une liste tenue par un administrateur** (`scopeAllows`, qui échoue fermé) : au début, le seul compte de l’utilisateur. Un administrateur n’y est pas par son rôle ; il s’y ajoute, comme pour toute fonction de `server/access.js`.
- **Un compte sans accès, ou un projet où le réglage est coupé, prend exactement le chemin d’aujourd’hui** — prompt, contrôles, kit, octet pour octet (la promesse que tiennent déjà M1, U1 et V7).

## 4. Décisions

:::why
Chaque décision nomme le bug qu’empêchait l’ancienne règle et le mécanisme qui l’empêche désormais ; une décision qui ne sait pas nommer les deux n’est pas prête.
:::

### D1 — Ce que le modèle peut écrire en mode Libre

:::why
Le but du mode est de cesser d’interdire les outils évidents ; la liste dit lesquels, pour qu’une passe en aval sache à quoi s’attendre.
:::

Dans un écran Libre, le modèle peut écrire un bloc `<style>`, des `@keyframes`, du SVG en ligne, du dessin `<canvas>`, et importer par leur nom les bibliothèques de D5 (`three`, `motion`, `d3`, `lottie-web`, `roughjs`, `ogl`, `lenis`). `stripForbiddenMotion` ne s’applique pas à un écran Libre. Les kits (`<Animated>`, `<Scene3D>`, `<Visual>`, `<ShapeFrame>`, les classes Ultra) restent disponibles et sont présentés comme des raccourcis, plus comme le seul chemin.

### D2 — Le contrat « figé » est injecté par Mocky

:::why
U2 existait parce qu’une animation écrite à la main n’honore aucun des trois chemins figés ; la garantie passe du code source à la frame, où c’est Mocky — et non le modèle — qui l’écrit.
:::

Chaque frame Libre reçoit, de Mocky, une feuille de style limitée à `[data-mocky-still]` et à `prefers-reduced-motion` qui mène chaque animation et chaque transition à son état final, un `requestAnimationFrame` qui s’arrête sur les chemins figés, des vidéos et des lotties en pause, et un drapeau qu’une bibliothèque peut lire. La capture et « Sans animation » posent l’attribut. Testé comme le kit d’U2 : une page de keyframes libres repose sur sa dernière image sur les trois chemins.

### D3 — Un arbitre WebGL dans la frame

:::why
Les presets étaient sûrs parce que chacun demandait un contexte au canevas ; une scène écrite par le modèle ne demande à personne, et le navigateur tue le plus ancien contexte en silence.
:::

Mocky enveloppe `HTMLCanvasElement.prototype.getContext` dans chaque frame Libre : un contexte `webgl`/`webgl2` n’est accordé que tant que l’autorisation du parent (`GL_BUDGET`, inchangé) dit que cet écran peut en tenir un, un seul par page, et il est rendu — après une image fixe — quand l’autorisation s’en va, exactement comme le fait `<Scene3D>` aujourd’hui. Un code qui ignore l’arbitre ne peut pas obtenir un contexte qu’on ne lui a pas donné.

### D4 — Capture : moins fidèle d’abord, native ensuite

:::why
L’utilisateur a accepté une vignette moins fidèle au début ; le dire dans le produit est ce qui empêche que ce soit lu comme un bug.
:::

La phase 1 garde html2canvas pour les écrans Libre et marque leurs vignettes et exports « approximatifs » quand la page utilise ce qu’il ne sait pas dessiner (WebGL, filtres, modes de fusion). Une phase suivante prend la photo avec un vrai navigateur — le Chromium du runner MCP (`screenshot`) — pour les écrans Libre, mesurée en coût et en délai avant de devenir la règle.

### D5 — Bibliothèques : locales, épinglées, tenues à jour par une tâche hebdomadaire

:::why
Le volet intégrité d’I3 est le mur et reste ; son volet « ajouté à la main » est ce qui gardait le catalogue vieux, et un script plus une tâche programmée sont ce qui enlève la main.
:::

- Une **import map** dans la frame Libre associe des noms nus à des bundles ESM sous `/vendor/esm/`, construits depuis des paquets npm à version exacte par `npm run vendor:update`, qui recalcule chaque SHA-256 de `public/vendor/VENDOR.md` (`npm run check:vendor` échoue toujours au moindre écart).
- Premier ensemble, le choix de l’utilisateur : **d3** (ISC), **lottie-web** (MIT), **rough.js** (MIT), **ogl** (Unlicense), **lenis** (MIT), à côté de three et motion. Chaque licence est lue dans le paquet au moment où il est embarqué ; tout ce qui n’est pas compatible GPLv3 est refusé par le script, pas par une relecture. **GSAP est exclu** (sa licence n’est pas libre).
- **Mises à jour automatiques**, le choix de l’utilisateur : une tâche CI hebdomadaire lance `vendor:update`, les tests et le build, et ouvre une pull request. Elle ne fusionne jamais ; une personne le fait.

### D6 — Films : des scènes libres, dans le bac à sable du worker

:::why
La règle fondatrice des films était une règle de sécurité autant que de qualité — le rendu tourne sur le serveur. L’utilisateur a choisi de la rouvrir ; elle se rouvre là où le mur de l’aperçu peut être reconstruit, et nulle part ailleurs.
:::

Un film peut porter une **scène libre** : une page HTML avec un `render(t)` écrit par le modèle, dessinée image par image par le moteur HyperFrames. Elle ne tourne que dans une iframe à origine opaque, dans la page du worker, avec `connect-src 'none'`, chaque requête interceptée et refusée sauf les ressources propres du worker, aucun secret dans cette page, et un budget de temps par image et par scène. Elle n’est jamais proposée aux compositions Remotion, ne voit le thème que comme une donnée, et c’est la dernière phase.

### D7 — Les passes qui réécrivent un écran

:::why
Polish, la correction d’accessibilité, l’ajustement, l’adaptation aux tailles, `keepLocks` et la retouche ont été écrits pour un code qui n’avait jamais de `<style>` ; sur un écran Libre, ils ne doivent pas défaire ce pour quoi le mode existe.
:::

Sur un écran Libre, `quality/policy.js` ramène au rang de conseil les règles qui signalent un mouvement ou un effet écrit à la main (comme `ULTRA_TREATMENTS` le fait pour Motion Ultra), les passes de correction et d’ajustement sont prévenues que les styles propres de la page font partie de son design, et une passe qui retire un bloc `<style>` ou un import que l’écran avait est refusée, comme un `ultraLoss`.

## 5. Nouveaux invariants (série L)

:::why
Chaque règle ci-dessous remplace une règle du filet ; écrites comme des invariants pour qu’un changement ultérieur ait à les discuter.
:::

- **L1 — Libre coupé, rien ne change.** Sans accès, ou le réglage coupé : la requête, les contrôles et le kit sont ceux d’aujourd’hui.
- **L2 — Le contrat « figé » est celui de Mocky.** Injecté par la frame sur chaque écran Libre, jamais demandé au modèle ; une animation libre repose sur sa fin sur les trois chemins figés.
- **L3 — Chaque bibliothèque est locale, épinglée et à licence vérifiée.** Le volet intégrité d’I3, inchangé ; l’import map ne nomme que des fichiers `/vendor/esm/` listés dans `VENDOR.md`.
- **L4 — Aucun contexte WebGL hors de l’arbitre.**
- **L5 — Le code du modèle ne tourne jamais avec les droits du serveur.** Une scène de film libre ne tourne que dans le bac à sable du worker (D6).

## 6. Phases

:::why
La première phase doit être assez petite pour se mesurer : les mêmes briefs générés avant et après, comparés sur capture.
:::

| Phase | Contenu | Fini quand |
|---|---|---|
| 1 | Le réglage Libre et sa liste d’accès ; le contrat figé (D2) ; `<style>`, keyframes, SVG, canvas libres ; `stripForbiddenMotion` coupé en Libre ; les passes (D7) ; vignettes « approximatives » | Les briefs de `bench/briefs/` générés Libre activé et coupé, comparés ; le contrat figé testé sur les trois chemins |
| 2 | L’arbitre WebGL (D3) ; `three` et `motion` par leur nom | Une page avec une scène three.js écrite à la main, sur un canevas de douze écrans, ne perd aucun contexte |
| 3 | `vendor:update`, l’import map, d3, lottie-web, rough.js, ogl, lenis ; la tâche hebdomadaire | `check:vendor` au vert ; une PR hebdomadaire s’ouvre sur une nouvelle version |
| 4 | Capture native des écrans Libre ; mesures après rendu (débordements, chevauchements, contraste sur les pixels) données à Polish | Les vignettes des pages WebGL et à filtres correspondent à l’aperçu |
| 5 | Créations : le code propre d’un écran sans relecture ; la réutilisation garde A1–A3 | `creations.test.ts` tient les deux chemins |
| 6 | Scènes de film libres (D6) | Une scène libre se rend, l’isolation des deux moteurs testée de bout en bout |

## 7. Risques

:::why
Nommer les façons d’échouer maintenant coûte moins cher que de les découvrir dans une vignette.
:::

- **Des pages moins cohérentes entre elles.** La direction mène toujours (palette, polices) ; Polish devient le filet visible.
- **Des vignettes et des exports moins fidèles** jusqu’à la phase 4 — dit dans le produit.
- **Une passe casse un code libre qu’elle ne reconnaît pas** — D7, et un test par passe.
- **Une mise à jour de bibliothèque casse des pages** — la PR hebdomadaire passe la suite ; rien n’est fusionné sans être lu.
- **Une scène de film libre sort de son bac à sable** — la même isolation que l’aperçu, testée de bout en bout avant d’être livrée ; réservée à l’administrateur.

## 8. Journal des décisions — 2026-11-28

:::why
Ce qui a été demandé et répondu, pour que personne n’ait à le reconstituer depuis une conversation.
:::

- Le tri mur/filet : accepté, **avec les films rouverts** — dans un bac à sable dédié sur le serveur (D6).
- Le mode Libre : **activé par défaut**, pour les comptes inscrits sur une liste tenue par un administrateur — d’abord le compte de l’utilisateur.
- Capture : **moins fidèle acceptée au début**, capture native dans une phase suivante.
- Bibliothèques d’abord : **d3, lottie-web, rough.js, ogl, lenis** ; GSAP exclu.
- Mises à jour : **automatiques, chaque semaine**, sous forme d’une pull request qu’une personne fusionne.
