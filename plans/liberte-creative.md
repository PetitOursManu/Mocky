# Liberté créative — feuille de route

Suivi de travail, pas de la documentation (même statut que `visuels.md` et
`sites-interactifs.md`). Les décisions et leurs raisons sont dans
`docs/adr/002-liberte-creative.md` (+ `docs/fr/`), série d'invariants **L**.
Le cadrage d'origine est dans l'historique git (commit `015130d`).

## Décisions de l'utilisateur (2026-11-28)

| Question | Réponse |
|---|---|
| Le tri mur / filet | Accepté, **en rouvrant les films** — dans un bac à sable dédié du worker (ADR, D6), jamais avec les droits du serveur |
| Mode Libre par projet ou par défaut | **Activé par défaut** |
| Qui y a accès | **L'administrateur d'abord** : une liste d'accès (`scopeAllows`, fermée par défaut), le compte de l'utilisateur seul au départ |
| Vignettes et exports moins fidèles | **Acceptés au début**, capture native dans une phase suivante |
| Bibliothèques en priorité | **d3, lottie-web, rough.js, ogl, lenis** (plus three et motion déjà embarqués) ; GSAP exclu |
| « À jour » | **Automatique, chaque semaine** : une tâche CI ouvre une PR, une personne fusionne |

## Phases

### Phase 1 — Le mode Libre et le contrat « figé »

- `Project.libre` (absent = activé pour un compte qui a l'accès) ; accès
  `libreMode.access` dans la configuration d'administration, lu par
  `scopeAllows` ; un interrupteur dans les réglages du projet et dans le
  composeur (comme Motion Ultra).
- Une section de prompt `LIBRE_SECTION` : `<style>`, `@keyframes`, SVG, canvas
  permis ; les kits présentés comme des raccourcis.
- `guardMotion` ne retire plus rien sur un écran Libre (les sept points
  d'entrée de `guardMotion(extractCode(…))` reçoivent le drapeau) ;
  `Screen.libre` mémorise que l'écran a été fait en Libre.
- Le contrat figé injecté par `Preview.tsx` et `capture.ts` sur un écran Libre :
  feuille sous `[data-mocky-still]` et `prefers-reduced-motion`,
  `requestAnimationFrame` gelé, vidéos en pause.
- Les passes (D7) : `ULTRA_TREATMENTS`-like dans `policy.js`, refus d'une passe
  qui retire un `<style>` ou un import.
- Vignettes marquées « approximatives » quand la page utilise WebGL, des
  filtres ou des modes de fusion.
- Invariant L1 : test « Libre coupé = requête identique » (comme
  `tests/ultra-off.test.js`).
- Banc : les briefs `bench/briefs/` générés Libre activé et coupé.

### Phase 2 — L'arbitre WebGL

- `getContext` enveloppé dans la frame Libre ; une seule scène vivante par page,
  sous l'autorisation du parent ; image fixe avant de rendre le contexte.
- `three` et `motion` importables par leur nom (import map vers les fichiers
  déjà embarqués).

### Phase 3 — Les bibliothèques à jour

- `npm run vendor:update` : bundles ESM sous `public/vendor/esm/`, versions
  exactes, licence lue et refusée si incompatible, `VENDOR.md` recalculé.
- d3, lottie-web, rough.js, ogl, lenis.
- `.github/workflows/vendor-update.yml` : chaque semaine, mise à jour, tests,
  build, PR.

### Phase 4 — Capture native et mesures après rendu

- Vignettes et exports des écrans Libre pris par le Chromium du runner ;
  coût et délai mesurés d'abord.
- Débordements, chevauchements, contraste sur les pixels, donnés à Polish.

### Phase 5 — Créations élargies

- Le code propre d'un écran Libre n'exige plus de relecture ; ce qui est
  réutilisé (bibliothèque du compte) garde A1–A3.

### Phase 6 — Scènes de film libres

- Une scène HTML avec `render(t)` écrite par le modèle, rendue par HyperFrames
  dans une iframe opaque du worker : `connect-src 'none'`, requêtes refusées,
  aucun secret, budget de temps. Réservée à la liste d'accès.

## État au 28/11/2026 — phase 1 livrée

Fait :

- Accès : `server/libre.js` (liste fermée, `scopeAllows`), Admin → Comptes →
  Mode Libre (`LibreAccessSettings.tsx`, `data-admin-setting="libre"`), action
  d'audit `config.libre` (nombre de comptes, jamais lesquels), `AuthUser.libre`.
- Projet : `Project.libre` n'est écrit qu'à `false` (absent = activé) ;
  interrupteur **Libre** dans le composeur, visible aussi en Auto (ce n'est pas
  une question d'Auto) ; passé aux nouveaux écrans, aux illustrations, aux
  campagnes et aux écrans d'un parcours.
- `LIBRE_CAP` dans `Screen.caps` au lieu d'un `Screen.libre` : la capacité
  porte la section `LIBRE_SECTION` dans les sept passes et dit à l'aperçu et à
  la capture que la frame doit le contrat figé.
- Contrat figé (L2) : `mockyLibreStill`, injecté par `Preview.tsx` et
  `capture.ts`. Vérifié dans Edge headless : une animation de 20 s et une
  transition de 30 s sont à leur fin sur les trois chemins, et bougent hors de
  ceux-ci.
- Passes (D7) : `LIBRE_TREATMENTS` dans `policy.js` (six traitements en
  conseil) ; Polish, Audit fix, Fit et Responsive refusent une réponse qui perd
  un `<style>` ou une keyframe (`keepLibre`) ; la modification le signale.
- « Approximatif » (D4) : badge **Libre** sur le canevas, avis dans le
  téléchargement d'un document quand la page demande WebGL, un filtre, un
  filtre d'arrière-plan, un mode de fusion ou un masque (`readLibre`, I1).
- Tests : `server/libre.test.js`, `src/lib/libre.test.ts`,
  `tests/libre-off.test.js` (L1). Doc : `docs/libre.md` (+ FR), série L dans
  les invariants, note dans CLAUDE.md.

Écarts au plan :

- **`guardMotion` reste en place en phase 1.** Sans import map, un `import` est
  un écran blanc ; l'ouvrir maintenant transformerait une ligne retirée en
  panne. Il s'ouvre avec la phase 2 (three, motion par leur nom).
- **Pas de refus pour un import retiré** : il n'y a pas encore d'import à perdre.
- **Le runner MCP n'envoie pas encore `libre`** : un écran créé par un
  assistant est fait avec les catalogues. À décider (et à brancher dans
  `src/runner/main.tsx`) avant d'ouvrir l'accès à d'autres comptes.
- **Banc non lancé** : pas de clé de fournisseur sur cette machine. Les briefs
  de `bench/briefs/` restent à générer Libre activé et coupé, sur l'instance.

## État au 28/11/2026 — phase 2 livrée

Fait :

- **Imports par leur nom** : `LIBRE_MODULES` (three, motion, motion/react,
  framer-motion). Pas d'import map : la frame n'a pas de modules, et n'en a pas
  besoin — `toPreviewModule(code, { libre })` réécrit ces imports en lectures
  des globales (`bindLibreImports`, ligne pour ligne), le code source garde de
  vrais imports. `guardMotion` les laisse passer en Libre (et `<motion.div>`),
  retire le reste (`@react-three/*`).
- **Bundles complets** : `three-full.js` (714 Ko, 188 Ko gzip) et
  `motion-full.js` (191 Ko, 67 Ko gzip), `npm run vendor:libre`, épinglés dans
  `VENDOR.md`. Chargés à l'affichage d'après les imports du code
  (`renderCapabilities`), jamais dans `Screen.caps` ; chacun remplace son jumeau
  partiel (`supersedes`). Les partiels auraient laissé `undefined` chaque classe
  que le modèle connaît et que le catalogue n'utilisait pas.
- **Arbitre WebGL** (L4) : `mockyLibreGL` enveloppe `getContext` dans une frame
  Libre, partage le hub de `<Scene3D>` (même classement, recopié), gèle en
  image fixe ce qui n'a pas la place, reprend un contexte tué par le navigateur.
  `<Scene3D>` marque son renderer (`__mockySceneMaking`).
- Mesuré dans Edge headless : 12 écrans Libre × 2 scènes three.js, 4 autorisés
  → 4 contextes vivants, les 20 autres scènes en image fixe ; retrait puis
  retour de l'autorisation → gel puis reprise. Le premier essai (gel à 600 ms,
  sans reprise) perdait les 4 contextes autorisés dans le pic du chargement.
- Tests : `src/lib/libreModules.test.ts`, `tests/libre-modules-off.test.js`.

Écarts :

- **Pas d'import map** (voir plus haut) ; la phase 3 élargira `LIBRE_MODULES`
  avec le même mécanisme, et ses bundles pourront rester des IIFE.
- **Le banc n'est toujours pas lancé** (pas de clé de fournisseur ici), et le
  runner MCP n'envoie toujours pas `libre`.
- La vignette d'une scène WebGL devrait sortir juste grâce à
  `preserveDrawingBuffer` (le sérialiseur lit le canvas) : non vérifié dans
  l'application, l'avis « approximatif » reste donc affiché pour WebGL.

## État au 28/11/2026 — phase 3 livrée

Fait :

- **Manifeste unique** `src/lib/libreLibraries.json` : sept bibliothèques
  (three, Motion, d3 7.9.2, lottie-web 5.13.0, roughjs 4.6.6, ogl 1.0.11,
  lenis 1.3.29), lu par le navigateur (`LIBRE_MODULES`, le registre, la
  section du prompt) ET par le script. three est maintenant épinglé exact.
- **`npm run vendor:update`** (`scripts/vendor-update.mjs`, remplace
  `build-vendor-libre.mjs`) : construit chaque IIFE, lit la licence de CHAQUE
  paquet mis dans un bundle (métafichier d'esbuild) et refuse tout ce qui sort
  d'une liste permissive avant d'écrire, réécrit les lignes de `VENDOR.md`.
  `--bump` passe d'abord les bibliothèques propres à Libre à leur dernière
  version.
- **Tâche hebdomadaire** `.github/workflows/vendor-update.yml` (lundi 05:17
  UTC, et à la main) : `--bump`, `check:vendor`, build, tests, puis une PR par
  `gh pr create`. Ne fusionne jamais ; ne touche pas three ni Motion (partagés
  avec le kit, mis à jour à la main avec leurs jumeaux partiels).
- Vérifié dans Edge sous la CSP de l'aperçu : d3 (une échelle et trois barres),
  lottie (animation en ligne), rough.js (un rectangle SVG), OGL (un pixel rouge
  lu dans le tampon), Lenis (instancié puis détruit), sans erreur.
- Invariant L3 (EN/FR), `tests/libre-libraries.test.js`, licences dans
  `docs/license.md`.

Écarts :

- **Pas d'import map ni d'ESM** : les bundles restent des IIFE liées par
  `bindLibreImports` (phase 2) ; un nouvel élément du manifeste n'a besoin de
  rien d'autre.
- **Les licences copyleft sont refusées même compatibles** (MPL-2.0, GPL) :
  un bundle peut finir dans le projet exporté d'une personne, que NOTICE lui
  laisse libre.
- **À faire par l'utilisateur** : autoriser GitHub Actions à créer des pull
  requests (Settings → Actions → General). Une PR ouverte avec `GITHUB_TOKEN`
  ne déclenche pas la CI : la tâche lance elle-même tests et build avant de
  l'ouvrir.

## État au 29/11/2026 — phase 4 livrée

Mesuré d'abord (serveur réel, runner sur Edge, un écran Libre avec une scène
three.js, un titre en dégradé découpé, un halo et un mode de fusion) :

| Capture | Délai | Taille |
|---|---|---|
| Première (Chromium démarre) | 6,2 s | 22 Ko (JPEG, haut de page) |
| Suivante, autre code | 4,0 s | 22 Ko |
| Même code | < 10 ms (déjà photographiée) | — |

Tout ce que html2canvas manque sort juste. Assez pour les vignettes (prises en
arrière-plan, une à la fois), trop pour ce qu'un clic attend : les exports de
documents restent sur la capture habituelle.

Fait :

- `POST /api/capture/native` : liste Libre, écran Libre (la capacité), une
  capture par compte à la fois ; sans runner, 503 avec la raison.
  `lib/nativeCapture.ts` découpe la région de la vignette ; tout échec revient
  à html2canvas, et un « pas de runner » n'est plus redemandé de la session.
- **Le gel d'une scène est peint par le parent du canvas** : la première
  capture native montrait un rectangle blanc au visage triste — Chrome dessine
  ainsi un contexte WebGL perdu, PAR-DESSUS le fond du canvas (et
  `content: url()` n'y change rien). Le canvas est masqué, le parent reçoit
  l'image fixe à sa place exacte, et tout revient au dégel. Corrige aussi les
  vignettes html2canvas des scènes gelées.
- Polish sur un écran Libre ajoute trois constats mesurés sur un rendu
  (`lib/renderedChecks.ts`) : `render-overflow` (`measureOverflowIn`),
  `render-overlap` (deux textes qui se couvrent à plus de 30 %),
  `render-contrast` (chaque texte sur ses pixels, sonde de lisibilité
  généralisée). Contraste « non mesuré » si la page utilise un effet que
  html2canvas ne peint pas (Q4). Sondes vérifiées dans Edge.
- Tests : `renderedChecks.test.ts`, routes dans `server/libre-routes.test.js`,
  gel par le parent dans `libreModules.test.ts`.

Écarts / non vérifié :

- **WebGL sur le serveur** : vérifié ici sur une machine avec GPU. Le Chromium
  de l'image Docker, sans GPU, a besoin de SwiftShader pour WebGL.
  **Activé le 29/11/2026 à la demande de l'utilisateur** :
  `--enable-unsafe-swiftshader` (repli seulement, jamais forcé là où il y a un
  GPU), coupé par `MOCKY_RUNNER_SWIFTSHADER=0` (`runnerWebglArgs`). Le
  drapeau élargit la surface d'un navigateur qui exécute du code de modèle ;
  ce qui le tient reste la règle réseau du runner, un contexte neuf par tâche
  et aucun jeton hors de l'origine de Mocky. Vérifié sous Windows (repli
  SwiftShader effectif) ; **pas encore dans l'image Docker Linux**.
- Exports de documents : toujours la capture habituelle (avis conservé).

## État au 29/11/2026 — phase 5 livrée

- `runCreationStage(brief, deps, { libre })` : sur un écran Libre, une
  création dont la relecture n'a pas répondu (`review-unavailable`) ou qu'elle a
  jugée bancale (`review-unsound`) est proposée À CET ÉCRAN seulement
  (`screenOnly`, avis `library.creations.screenOnly`) et jamais enregistrée ;
  `review-malicious` reste refusé ; règles (`check.ts`) et rendu d'essai
  passent toujours avant. Hors Libre, rien ne change (A1 entier).
- `creations.test.ts` tient les deux chemins (Libre et non Libre). A1 (EN/FR)
  nomme l'exception ; doc Créations (EN/FR).

Écart : la relecture n'est PAS supprimée en Libre — c'est elle qui décide
de l'entrée dans la bibliothèque, et la supprimer aurait fermé le réemploi.
Ce qui change, c'est qu'elle ne peut plus priver l'écran de sa création.
Les règles de `check.ts` restent les mêmes : une création enregistrée peut être
proposée à un écran non Libre.

## État au 29/11/2026 — phase 6 livrée, chantier terminé

Fait :

- **Hors du catalogue** : une scène libre n'est jamais une VideoTimeline. Ses
  routes (`/api/video/free/compose`, `/api/video/free/render`, le worker
  `/render-free`), sa page, HyperFrames seul — jamais Remotion, pas de repli.
  La règle fondatrice reste entière pour tous les autres films.
- **Le bac à sable du worker** (`worker/video/freeScene.js`) : iframe
  `sandbox="allow-scripts"` (origine opaque), deux CSP sans réseau, aucune
  adresse hors `data:`, aucun secret dans la page ; horloge du film (Date,
  performance, rAF, animations CSS/Web réglées sur t, minuteries coupées) ;
  budget de 1,5 s par image.
- **Ce que le vrai moteur a appris** (trois essais avant le premier film) :
  le runtime d'HyperFrames écoute les messages de la fenêtre pour son propre
  protocole et avalait ceux de la scène → un `MessageChannel` privé ; il
  remplace l'iframe après le script de la page → `load` écouté en capture sur
  le document, et une connexion tentée tout de suite ; mesuré à chaque fois.
- **Accès** : films ET liste Libre (`mayFree`, `/status` publie `freeScene`) ;
  la composition compte dans le quota du forfait gratuit comme `/compose`.
- **Panneau** : onglet « Scène libre » dans Motion Ultra (`FreeScenePanel.tsx`),
  aperçu en direct dans une frame `sandbox="allow-scripts"` sans réseau.
- **Vérifié** : isolation dans un vrai navigateur (une scène hostile — fetch,
  XHR, beacon, socket, import, worker, image, iframe, formulaire, navigation,
  `parent`, stockage, cookie — face à un serveur témoin : rien entendu) ; rendu
  réel HyperFrames d'une scène (2 s, 60 images, canvas et `@keyframes` menés
  par le temps du film) ; la même scène hostile rendue par HyperFrames : témoin
  muet, images qui bougent.
- Tests : `tests/free-scene-isolation-e2e.test.js`, `tests/free-scene.test.js`,
  `worker/video/freeScene.route.test.js`, `worker/video/freeScene.render.test.js`
  (sautée sans le producteur installé). L5 (EN/FR), doc Export vidéo et Libre.

Non vérifié :

- **Dans l'image Docker du worker** (Linux, son propre headless shell) : vérifié
  ici sous Windows avec le headless shell de Playwright. Le premier rendu sur
  l'instance est le vrai test.
- **Avec un vrai modèle** : pas de clé de fournisseur ici. La qualité des scènes
  écrites reste à juger, comme le banc des phases précédentes.

Le chantier « liberté créative » est terminé (phases 1 à 6).
