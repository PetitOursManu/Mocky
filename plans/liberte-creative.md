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

## État

Rien n'est codé. Prochaine étape : la phase 1.
