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

Prochaine étape : la phase 3 (`vendor:update`, d3, lottie-web, rough.js, ogl,
lenis, la tâche hebdomadaire).
