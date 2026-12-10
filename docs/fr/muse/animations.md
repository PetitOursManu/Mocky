---
source_hash: 6b4e3bd3d7c8
---

# Animations

Le mouvement dans Mocky repose sur [Motion](https://motion.dev), et **le modèle
qui génère n'en écrit jamais une ligne**. Il n'a aucun accès à l'API de la
bibliothèque : pas de `motion.div`, pas de transition, pas d'objet de variantes.
Il choisit un nom dans une liste fermée.

```jsx
<Animated preset="fade-up" trigger="view" delay={0.1} as="section">…</Animated>
<Animated preset="iris-in" trigger="scroll">…</Animated>
<Animated preset="squish" trigger="click"><button>Acheter</button></Animated>
<Ticker speed={24} pauseOnHover>{logos}</Ticker>
<CountUp to={1284} suffix="+" />
<AnimatedText as="h1" preset="mask">Un titre, mot après mot</AnimatedText>
```

Tout le reste — les variantes, les ressorts, les seuils de détection, le repli en
CSS — est écrit et testé une fois, dans
`src/lib/capabilities/snippets/Animate.ts` et `AnimateFx.ts`.

---

## Pourquoi la liste est fermée

C'est la décision centrale, et ce n'est pas une question de goût.

Un modèle qui écrit du code d'animation à la main produit trois types d'échecs
qu'aucune relecture automatique n'attrape.

**Une API mal mémorisée.** Motion a changé de nom, de paquet et d'interface :
`framer-motion` est devenu `motion/react`. Les modèles ont lu les trois époques.
Un import faux ou une propriété qui n'existe pas ne donne pas une animation moins
jolie : cela donne un écran qui ne s'affiche pas.

**Un état de repos invisible.** Une entrée qui part de `opacity: 0` et dont
l'animation ne démarre jamais laisse une **page blanche**. Ce n'est pas une
dégradation, c'est du contenu perdu.

**L'imprévisibilité.** Chaque écran inventerait ses propres durées, ses propres
courbes et ses propres distances, et un projet de douze écrans n'aurait aucun
vocabulaire de mouvement commun.

Avec une liste fermée, le pire que le modèle puisse faire est de **nommer un
preset qui n'existe pas**, ce qui affiche un élément ordinaire, non animé, avec
son contenu intact.

C'est le même raisonnement que pour le registre de capacités : réduire la surface
sur laquelle le modèle peut se tromper, et déplacer la complexité dans du code
testé.

---

## Les vingt-six premiers presets

Ce sont ceux qu'utilisent tous les anciens écrans. Le catalogue complet, environ
cent cinquante noms, est sous [Le moteur à déclencheurs](#le-moteur-à-déclencheurs).

| Catégorie | Preset | Effet |
|---|---|---|
| **Entrées** | `fade-in` | Opacité de 0 à 1, 400 ms |
| | `fade-up` | Opacité plus une montée de 16 px, 400 ms, `easeOut` |
| | `scale-in` | Un ressort, `stiffness: 300`, `damping: 24` |
| | `slide-left` | Entre par la gauche (−32 px), 450 ms |
| | `slide-right` | Entre par la droite (+32 px), 450 ms |
| | `blur-in` | Un flou de 12 px qui se lève, 500 ms |
| | `stagger-list` | Les enfants apparaissent l'un après l'autre, à 0,06 s d'intervalle |
| **Survol** | `hover-lift` | Se soulève de 4 px avec une ombre |
| | `hover-glow` | `scale(1.02)` plus `brightness(1.08) saturate(1.08)` |
| | `rise` | Opacité plus une montée de 48 px, 700 ms — un grand titre, une grande image |
| | `slide-down` | Entre par le haut (−24 px), 450 ms |
| | `zoom-out` | Arrive à `scale(1.12)` et se pose, 800 ms — une image |
| | `flip-up` | Se redresse de 60° autour de son bord bas, 600 ms |
| | `rotate-in` | Tourne de −8° et grandit jusqu'à sa place, un ressort |
| | `bounce-in` | Jaillit de `scale(0.6)` et dépasse, `damping: 12` — un badge, un prix |
| | `reveal-up` | Découvert depuis le bas par un `clip-path`, 800 ms : rien ne bouge |
| | `wipe-right` | Découvert de gauche à droite, 800 ms |
| **Survol** | `hover-scale` | `scale(1.04)` |
| | `hover-rotate` | `rotate(-2deg) scale(1.03)`, un autocollant qu'on soulève |
| **Défilement** | `parallax` | Dérive plus lentement que la page, profondeur 0,25 |
| **Pointeur** | `tilt-3d` | Se tourne vers le curseur dans sa propre perspective, 9° |
| **Boucle** | `float` | Flotte de 8 px vers le haut et revient, 5 s |
| | `pulse` | Respire jusqu'à `scale(1.04)` et revient, 2,4 s |
| | `spin-slow` | Un tour toutes les 24 s — un badge rond, une étoile |
| | `wobble` | Oscille de ±3°, 3 s |
| **Sortie** | `exit-slide` | Entre par la gauche, sort par la droite quand l'élément est retiré |

Deux détails méritent une explication.

**`stagger-list` se pose sur la liste, pas sur chaque élément.** C'est dit
explicitement dans la description que lit le modèle, parce que l'erreur inverse
est naturelle et produit onze animations simultanées au lieu d'un décalage.

**Une boucle ne s'arrête jamais, donc elle est proposée pour UNE petite chose.**
Les quatre boucles sont des keyframes CSS dans les deux moteurs — une variante
n'apporte rien à un mouvement qui ne finit pas — et la fiche que lit le modèle
les tient à l'écart de tout texte à lire. Une capture les fige au repos
(`__mockyStill`) : un badge pris en plein tour est un badge mal placé.

**`hover-glow` joue sur la lumière, pas sur la couleur.** L'écran généré a sa
propre palette, et ce preset ne doit pas la deviner. `brightness` fonctionne sur
n'importe quel fond, alors qu'un halo coloré codé en dur se battrait avec la
moitié des directions artistiques.

Un nom absent de cette liste **n'est pas une erreur**. `MOCKY_PRESETS[name]` vaut
`undefined`, `animating` est faux, et le composant affiche un élément ordinaire
avec son `className`, son `style` et ses enfants.

### La liste est déclarée deux fois, exprès

```ts
export const ANIMATE_PRESETS = ['fade-in', 'fade-up', /* … */] as const
export type AnimatePreset = (typeof ANIMATE_PRESETS)[number]
```

`ANIMATE_PRESETS` est écrite **à côté** de la source, et non déduite d'elle. Ce
qui atteint réellement le modèle, ce sont les métadonnées `components` du
registre. Un nom présent dans l'un et absent de l'autre est exactement l'écart
que `validatePack` existe pour attraper.

---

## Les composants

### `<Animated>`

Le seul emballage. `preset` est **obligatoire**. `delay` est en secondes, borné à
`[0, 2]`. `as` choisit la balise, `div` par défaut.

### `<Ticker>`

Une rangée qui défile indéfiniment : bandeaux de logos, témoignages, étiquettes.

La piste est **dupliquée automatiquement**, donc passez les éléments **une seule
fois**. `speed` est le nombre de secondes par passage complet — plus le nombre
est grand, plus c'est lent — borné à `[4, 120]`. `reverse` inverse le sens.
`pauseOnHover` est actif par défaut.

La piste est décalée d'exactement **la moitié de sa largeur**, donc la couture
est invisible et le point de bouclage ressemble exactement au départ. Ce détail
est aussi ce qui lui fait survivre au mode « sans animation » : ramener
l'animation à un passage instantané la pose à −50 %, ce qui donne la même image.

### `<CountUp>`

Un nombre qui compte quand il entre dans le champ de vision. `to` est
obligatoire. `duration` est borné à `[200, 6000]` ms et `decimals` à `[0, 3]`.
L'accélération est un `easeOutCubic` : rapide au début, puis il se pose sur le
nombre. Les milliers sont espacés automatiquement.

Il affiche un `<span>` en ligne, donc emballez-le vous-même dans un titre ou un
paragraphe pour le styler.

**Quand l'animation est coupée, il affiche la valeur finale.** Une statistique
bloquée à 0 est pire qu'une statistique qui n'a pas bougé : elle est **fausse**.

### `<AnimatedText>`

Une ligne de texte dont les mots — ou les lettres, avec `by="letter"` — arrivent
l'un après l'autre quand elle entre dans le champ de vision. Ses enfants doivent
être du **texte brut**. `as` est la balise (un titre, le plus souvent), `preset`
vaut `up`, `fade`, `blur` ou `mask` (chaque mot glisse vers le haut depuis
derrière une ligne), `stagger` les secondes entre deux morceaux.

Des transitions CSS simples, sans Motion. La phrase entière est le nom
accessible de l'élément et les morceaux sont cachés aux lecteurs d'écran : on
entend un titre, pas une liste de mots. Un mot ne se coupe jamais sur deux
lignes, lettres ou non.

**Quand l'animation est coupée, c'est le texte brut** — le balisage qu'aurait eu
un titre — si bien qu'une capture, un PDF ou « Sans animation » ne peuvent pas
deviner qu'il a été découpé. Ce n'est pas le `TextReveal` du pack retiré, qui
prenait une prop `text` : un autre nom, pour qu'un modèle qui se souvient de
l'ancien ne puisse pas charger le mauvais composant.

---

### Les six arrivés avec le moteur à déclencheurs

Tous les noms commencent par `Animated` : le pack partage une seule portée avec le
code généré, et un modèle qui écrit son propre `FlipCard` à côté d'un `FlipCard`
du pack obtient une erreur de syntaxe au lieu d'un écran.

| Composant | Ce qu'il fait | Sans animation |
|---|---|---|
| `<AnimatedWord words>` | Un mot de titre qui change sans cesse, dans une boîte aussi large que le plus long | Le premier mot |
| `<AnimatedScrollText>` | Une ligne géante qui glisse de côté avec le défilement | La ligne, immobile |
| `<AnimatedProgress>` | Une barre de lecture fixée au bord de la fenêtre | Rien |
| `<AnimatedCollapse open>` | S'ouvre à sa propre hauteur, via `grid-template-rows` | S'ouvre d'un coup |
| `<AnimatedFlip front back>` | Une carte à deux faces qui tourne en 3D, au `hover` ou au `click` | Tourne d'un coup |
| `<AnimatedCursorGlow>` | Une lumière douce qui suit le pointeur | Rien |

`<AnimatedText>` gagne aussi `down`, `scale`, `rotate`, `flip`, `slide-left`,
`slide-right`, `skew`, `glow`, `elastic`, et trois presets dessinés par leur propre
composant : `scramble`, `typewriter` et `scroll-fill`. Il accepte `trigger="view"`
ou `"load"`.

---

## Le moteur à déclencheurs

Un preset dit **ce qui** bouge et `trigger` dit **quand**. Ce sont deux axes
séparés : soixante-dix entrées fois six déclencheurs tiennent dans une table et une
fonction. La table est `MOCKY_FX` dans `AnimateFx.ts`, et elle tourne sur la Web
Animations API.

| `trigger` | Quand | Disponible pour |
|---|---|---|
| `view` | Le bloc arrive à l'écran, une fois. `repeat` le rejoue | Entrées, ponctuelles |
| `load` | Au chargement de la page | Entrées, ponctuelles, boucles |
| `scroll` | Lié à la position de défilement, annulé en remontant | Entrées, liées au scroll |
| `hover` | Sous le curseur, ou au focus clavier | Entrées, ponctuelles, états, boucles |
| `click` | À chaque clic. Sur un état, c'est une bascule | Entrées, ponctuelles, états |
| `change` | Quand `on={valeur}` change | Entrées, ponctuelles |

Un déclencheur inutilisable par une famille devient le défaut de cette famille :
rien n'attend un événement qui ne peut pas arriver. `stagger` applique n'importe
quelle entrée aux enfants directs du bloc, et `speed` vaut `fast` ou `slow`.

| Famille | Noms | Usage |
|---|---|---|
| Entrées | 70 en six groupes : soft, depth, turn, curtain, spring, styled | Comment un bloc arrive |
| Ponctuelles | 17, comme `shake`, `jelly`, `tada`, `squish` | Réponse à un clic |
| États | 18, comme `hover-float`, `hover-pop`, `hover-nudge-right` | Sous le curseur, annulés quand il part |
| Boucles | 18, comme `levitate`, `morph`, `orbit` | Une petite décoration par section |
| Liées au scroll | 17, comme `parallax-fast`, `scroll-zoom-in`, `scroll-wipe` | Images et bandeaux |
| Pointeur et clic | `magnetic`, `spotlight`, `tilt-glare`, `cursor-parallax`, `hover-shine`, `hover-zoom`, `ripple`, `burst` | Dessinés par une fonction |

Pourquoi ce n'est pas construit sur Motion, chaque point ayant été trouvé en lisant
le premier moteur :

- **« Au scroll » doit vouloir dire au scroll.** Avec Motion, `animate: 'visible'`
  joue au montage : une section sous la ligne de flottaison avait fini avant que
  quiconque l'atteigne. Ici, l'animation est mise en pause sur sa première image et
  libérée par un observateur.
- **`stagger-list` ne faisait rien.** `staggerChildren` n'atteint que les enfants
  qui sont des composants Motion, et ceux d'une liste générée sont des éléments
  simples. Ici, les enfants sont les cibles.
- **Le positionnement Tailwind survit.** Les keyframes utilisent les propriétés
  individuelles `translate`, `scale` et `rotate`, qui se composent avec
  `-translate-x-1/2`. Une liste qui s'arrête sur `{}` finit sur le style propre de
  l'élément, donc `opacity-80` ne saute pas. Les presets qui ont besoin d'une
  perspective ou d'un skew remplacent `transform` le temps de leur durée, et la
  fiche lue par le modèle le dit.

Le premier moteur reste pour un cas. `mockyFxWanted` lui envoie un écran **sans
`trigger`** sur un des noms d'origine, parce que cet écran a été validé avec ce
comportement. `tilt-3d` et `exit-slide` y restent aussi.

Trois règles empêchent de perdre du contenu :

- Un bloc du premier écran est libéré tout de suite. `drop-in` en haut de page
  attendrait sinon une intersection que son propre déplacement empêche.
- Les positions viennent de la mise en page, jamais de `getBoundingClientRect`. Un
  rect inclut le translate que l'animation vient d'écrire, et un parallaxe qui
  mesure son propre déplacement tremble.
- Une portion de défilement qui dépasse la fin de la page est coupée à la bonne
  longueur, pour que le dernier bloc puisse finir. Une page qui ne défile pas est
  à la fin.

`MOTION_PLAN`, dans `generate.ts`, donne au modèle un ordre de travail : l'ouverture
sur `load`, une seule famille d'entrées sur `view`, deux effets liés au scroll au
plus, des réponses au clic, et de la retenue sur les écrans d'application. Il est
omis sur les documents, et rédigé pour qu'une réparation ne le prenne pas pour une
demande.

Le lecteur de prototype a une transition à lui, entre les écrans : un glissé-fondu
dans le sens du déplacement.

---

## Deux moteurs, un seul contrat

Motion est copié localement et chargé comme capacité, donc il est normalement là.
Quand il ne l'est pas — le script a échoué, ou l'écran a été généré avant que la
capacité existe — **les mêmes presets tournent sur un petit chemin en CSS et
IntersectionObserver**.

Le contrat du composant ne change pas. Seule la fluidité change.

| | Avec `window.Motion` | Sans |
|---|---|---|
| Entrées | Variantes `hidden`/`visible` | Classes CSS `from`/`to` et une transition, déclenchées par IntersectionObserver |
| Survol | `whileHover` | `onMouseEnter`/`onMouseLeave` qui écrivent les styles à la main |
| `parallax` | **le même code** | **le même code** |
| Sortie | `AnimatePresence` | Pas de sortie ; l'élément disparaît simplement |

`parallax` est **piloté par le défilement**, donc c'est le même code DOM dans les
deux moteurs : il n'y a rien qu'une variante puisse décrire.

Un `requestAnimationFrame` est planifié depuis un écouteur `scroll` passif. Le
décalage est calculé à partir du centre de l'élément par rapport au centre de la
fenêtre — −1 au-dessus, 0 centré, +1 en dessous — et borné à ±80 px. Cela
maintient le bloc près de sa position de mise en page à toutes les hauteurs de
défilement, donc il ne sort jamais de sa propre section.

---

## L'échappatoire statique

```js
var mockyMayAnimate = function () {
  try {
    if (window.__mockyAnimations === false) return false;
    if (document.hidden) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  } catch (e) { return false; }
  return true;
};
```

Trois raisons de ne pas animer, plus une quatrième qui sert de filet, et toutes
appartiennent à l'utilisateur.

`document.hidden` est celle qui a été mesurée et qui n'est pas évidente. Motion
maintient un élément dans son état `initial` jusqu'au démarrage de sa boucle
d'images, et **les navigateurs n'exécutent pas cette boucle dans un onglet en
arrière-plan**. Une maquette ouverte dans un onglet inactif restait donc à
`opacity: 0` indéfiniment : un écran blanc, pas un écran en retard.

Dans chacun de ces cas, l'élément s'affiche dans son **état final,
immédiatement**. Une maquette qui montre son contenu sans l'animer est une petite
perte ; une maquette qui ne montre rien est un bug.

### Le piège des hooks

La décision est prise **une fois, au montage**, et figée dans une référence :

```js
var allowed = React.useRef(null);
if (allowed.current === null) allowed.current = mockyMayAnimate();
```

Et **tous les hooks s'exécutent à chaque rendu, sans condition**.

Ils se trouvaient auparavant après le retour anticipé, ce qui est un bug qui
attend son heure. `document.hidden` peut basculer pendant qu'une maquette est
ouverte — vous changez d'onglet, puis revenez — et le rendu suivant du parent
prendrait alors le chemin court en appelant **moins** de hooks que le précédent.
C'est l'erreur « Rendered fewer hooks than expected », et elle tue tout le cadre.

Les effets ne font simplement rien quand il n'y a rien à faire.

---

## L'interrupteur

Trois états, pas deux. Ils vivent dans `src/lib/animations.ts` et sont **par
appareil et persistants**, comme le thème : c'est une préférence de travail, pas
une propriété du projet.

| État | Effet |
|---|---|
| `auto` *(défaut)* | La sélection existante s'applique : la liste courte par mots-clés, éventuellement affinée par le planificateur |
| `on` | `animate` et `motion-lib` sont ajoutés quoi qu'il arrive |
| `off` | `animate` et `motion-lib` sont retirés, et les écrans déjà générés sont figés |

Un interrupteur à deux positions aurait jeté une décision que Mocky prend déjà
correctement la plupart du temps : une landing page veut des entrées, une table
d'administration non.

`auto` conserve cette décision. Les deux autres états existent pour les fois où
elle se trompe : `on` quand un écran jugé statique mérite quand même de
respirer, `off` quand une démonstration doit rester immobile — un enregistrement
d'écran, une machine lente, un client qui déteste le mouvement.

```js
const ANIMATION_CAPS = ['animate', 'motion-lib']
```

`off` retire **aussi la bibliothèque**. Laisser `motion-lib` chargerait 129 ko
dans un aperçu qui n'a rien à animer.

`applyAnimationMode()` est appliqué **une seule fois**, après que la liste courte
et le planificateur ont dit ce qu'ils avaient à dire. Le reste du chemin de
génération ignore que ce mode existe.

### Par écran

Chaque écran peut passer outre le réglage global, depuis la barre au-dessus de sa
vignette ou depuis son menu contextuel. `Screen.animations` contient :

| Valeur | Signification |
|---|---|
| `undefined` *(le cas courant)* | Suivre le réglage global. C'est ce que dit chaque écran généré avant que l'option existe |
| `true` | Cet écran anime |
| `false` | Cet écran reste immobile |

La résolution est `animations={s.animations ?? animations}`. C'est enregistré et
cela voyage avec le projet, parce que « cet écran-là doit rester immobile pour la
démonstration » est une propriété de l'écran, pas de la session ouverte à ce
moment-là.

### Ce que « off » doit réellement faire

Le drapeau `window.__mockyAnimations` n'atteint que `<Animated>`.

Un écran animé par une classe Tailwind `animate-*`, un `@keyframes` écrit à la
main, une transition CSS ou le pack `motion` retiré continuerait de bouger — et
du point de vue de l'utilisateur, l'interrupteur **serait** cassé.

Les animations sont donc **menées à leur terme** plutôt que retirées :

```css
*,*::before,*::after{
  animation-duration:0.01ms !important;
  animation-delay:0ms !important;
  animation-iteration-count:1 !important;
  animation-fill-mode:forwards !important;
  transition-duration:0.01ms !important;
  transition-delay:0ms !important;
  scroll-behavior:auto !important
}
```

`animation: none` sur un fondu dont l'état de repos est `opacity: 0` laisserait
le contenu **définitivement invisible** : une maquette blanche au lieu d'une
maquette immobile. Écraser la durée et forcer la dernière image la pose à
`opacity: 1`.

C'est la même recette que celle utilisée par la feuille de style de Mocky pour
`prefers-reduced-motion`, et pour exactement la même raison.

Basculer l'interrupteur **reconstruit le document** : `animations` figure dans la
liste de dépendances de l'effet qui construit le `srcDoc`, sinon les écrans déjà
posés sur le canevas garderaient le réglage avec lequel ils ont été construits.
Un test verrouille les deux points :

```js
expect(preview).toContain('animation-fill-mode:forwards !important')
expect(preview).not.toMatch(/animation:\s*none\s*!important/)
expect(preview).toMatch(/\[code, frameId, hideScrollbars, resolvedCaps, animations\]/)
```

---

## Quand le modèle écrit du Motion quand même

On dit au modèle qu'il n'y a pas de système de modules dans l'aperçu, et il ne
voit jamais que `<Animated>`. Il glisse quand même :
`import { motion } from "motion/react"` et `<motion.div>` sont des réflexes
acquis sur tout Internet, et l'un ou l'autre dans un écran généré est un échec
d'affichage **net**, pas une dégradation.

`stripForbiddenMotion()`, dans `src/lib/stripMotion.ts`, les retire par un
**parcours d'arbre syntaxique Babel**, jamais par une expression régulière
(invariant I1) :

```js
const MOTION_MODULE = /^(motion|framer-motion)(\/.*)?$/
```

Un `ImportDeclaration` dont la source correspond est supprimé.

Un `JSXMemberExpression` dont l'objet est l'identifiant `motion` est réécrit :
`<motion.section className="hero">` devient `<section className="hero">`.
L'élément survit **avec ses enfants, sa `className` et son contenu**, et
simplement il n'anime pas. C'est le même contrat que partout ailleurs dans cette
fonctionnalité : dégrader vers la version statique, jamais vers un cadre vide.

Ce qu'il ne touche **pas** : `<Animated>`, et un composant que l'utilisateur
aurait légitimement appelé `Motion`. Seul l'espace de noms `motion` en
minuscules, celui sous lequel la bibliothèque est connue, est visé. Si la balise
renommée ne commence pas par une minuscule, elle retombe sur `div` — une balise
JSX avec une majuscule est une référence de composant, pas un élément HTML.

La fonction **ne lève jamais**. Un fichier que Babel ne peut pas analyser est
renvoyé tel quel, parce que le compilateur en aval signalera cette erreur de
syntaxe bien mieux qu'elle ne le pourrait, et qu'avaler le code ici
transformerait une erreur réparable en écran vide.

Une suppression est **signalée dans la console**, jamais faite en silence :

```
[mocky] raw Motion code removed from the generated screen (<motion.div>) —
animations come from <Animated preset="…"> only.
```

Réécrire en secret la sortie de quelqu'un est le genre de magie qui rend un outil
peu fiable.

---

## Motion, copié localement

Motion est fixé à une version **exacte** dans `package.json` — `"motion":
"12.43.0"`, sans `^` — et le bundle navigateur est produit par
`scripts/build-vendor-motion.mjs`.

**Pourquoi un script.** Tous les autres bundles de `public/vendor/` sont copiés
depuis `node_modules`, parce qu'ils livrent déjà une version navigateur. Motion
12 ne publie que de l'ESM et du CJS, et l'iframe d'aperçu n'a aucune résolution
de modules : elle charge des scripts ordinaires et lit des variables globales sur
`window`.

```js
stdin: { contents: `export { motion, AnimatePresence, useReducedMotion } from 'motion/react'` }
bundle: true, format: 'iife', globalName: 'Motion'
```

Uniquement ce dont `<Animated>` a besoin. L'interface complète de Motion n'est
volontairement pas exposée — c'est toute la raison d'être du registre de presets
fermé — donc il n'y a aucune raison de livrer les parties que personne n'appelle.

**React n'est pas embarqué.** Un plugin esbuild redirige `react` et `react-dom`
vers les variables globales que la coquille d'aperçu a déjà posées :

```js
args.path === 'react' ? 'module.exports = window.React' : 'module.exports = window.ReactDOM'
```

Embarquer un second React donnerait deux répartiteurs à la page, et **chaque hook
lèverait « invalid hook call »** dès le premier affichage d'un composant Motion.

**Après une montée de version.** Relancez le script, recopiez l'empreinte SHA-256
affichée dans `public/vendor/VENDOR.md`, et **vérifiez les presets à l'œil**.
Motion a déjà livré une mise à jour qui a **cessé d'animer en silence, sans lever
la moindre erreur** : « pas d'erreur dans la console » ne prouve rien ici.

---

## Le pack retiré

Avant `<Animated>`, il y avait une capacité `motion` : douze composants
uniquement en CSS — `FadeIn`, `Stagger`, `Marquee`, `Counter`, `Reveal`,
`ShimmerButton`, `BentoGrid`, `BentoCard`, `BorderBeam`, `TextReveal`,
`Meteors`, `AnimatedBeam`.

Elle est marquée `retired: true` : **injectée** pour les écrans qui la portent
dans `Screen.caps`, **jamais documentée** au modèle. Le mécanisme complet est
dans la [vue d'ensemble de l'architecture](../architecture/overview.md).

**« Ajouter des animations »**, dans le menu d'un écran, superpose du mouvement à
un écran déjà généré, à trois intensités (`subtle`, `moderate`, `rich`). Cette
action réactivait autrefois ce pack ; elle propose désormais le vocabulaire d'un
nouvel écran.

```js
const capIds = withAnimations(screen.caps ?? [])
```

C'est un chemin d'**édition**, donc `EDIT_RULES` s'applique : le modèle ne peut
ajouter que du mouvement, et le contenu, le texte, les couleurs, la mise en page
et la structure restent identiques à l'octet près. L'instruction nomme des
presets d'`<Animated>`, `<AnimatedText>`, `<CountUp>` et `<Ticker>`, et
`animations.test.ts` tient ces noms au catalogue. Elle donne toujours un
`trigger` : avec lui, `<Animated>` garde tous les attributs de l'élément qu'il
remplace.

Une subtilité vaut d'être connue. Les capacités retirées sont sautées dans la
boucle de documentation de `buildCapabilitiesPrompt()`, donc un composant retiré
n'a aucune signature dans le prompt, et c'est pourquoi cette action a cessé de
les demander. Un écran qui porte déjà l'identifiant `motion` reçoit encore le
paragraphe final « ANIMATION: use the components listed above (…) » avec leurs
noms, et l'édition laisse ces composants à leur place.

Enfin, `applyAnimationMode('off')` ne retire **que** `animate` et `motion-lib`.
Un écran construit sur le pack retiré garde donc ses composants, et c'est le CSS
d'écrasement décrit plus haut qui le fige, pas la sélection de capacités. C'est
précisément pour ce cas que cet écrasement existe.

---

## Composants d'interface (d'après les exemples de motion.dev)

Neuf packs ajoutent les mouvements d'interface d'un site ou d'une appli
actuels : des onglets dont l'indicateur glisse, une modale qui grandit depuis
sa carte, des toasts, une feuille du bas, un carrousel. Leur comportement a été
étudié sur les exemples de [motion.dev](https://motion.dev/examples), sans en
copier le code : une partie de ces exemples relève de Motion+, qui est
propriétaire.

Comme pour `<Animated>`, le modèle n'anime rien lui-même : il nomme un
composant, et c'est le composant qui bouge. Un pack n'est proposé que si la
demande réclame ce qu'il fait, en mots simples, en français ou en anglais
(« onglets animés », « bottom sheet », « toast de confirmation », « transition
de page »…).

| Pack | Composants | Demande type |
|---|---|---|
| `ui-layout` | `AnimatedTabs`, `AnimatedExpand`, `AnimatedDialog`, `AnimatedFolder`, `AnimatedReorder`, `AnimatedLayoutGrid` | Des onglets qui glissent, une carte style App Store qui s'ouvre, une liste à réordonner par glisser |
| `ui-stacks` | `AnimatedPresenceList`, `AnimatedNotifications`, `AnimatedToaster`, `animatedToast()` | Une liste de tâches dont les éléments arrivent et partent, des notifications empilées, des toasts |
| `ui-feedback` | `AnimatedStatusButton`, `AnimatedHoldButton`, `AnimatedRollingLabel`, `AnimatedCartButton`, `AnimatedFab`, `AnimatedRadialMenu`, `AnimatedConfetti`, `AnimatedLoader` | Un bouton qui affiche un spinner puis une coche, un appui long pour confirmer, l'ajout au panier, des confettis |
| `ui-gestures` | `AnimatedSheet`, `AnimatedSwipeRow`, `AnimatedSwipeDeck`, `AnimatedPinch`, `AnimatedCommandPalette`, `AnimatedContextMenu`, `AnimatedMegaMenu` | Une feuille du bas, glisser pour supprimer, des cartes à swiper, pincer pour zoomer, une palette ⌘K |
| `cursor` | `AnimatedCursorTrail`, `AnimatedCursorFollow`, `AnimatedCursorSnap`, `AnimatedCursorLabel`, `AnimatedCursorTarget`, `AnimatedCursorField` | Un curseur personnalisé ou magnétique, une traînée d'images, une grille qui réagit au curseur |
| `scroll-fx` | `AnimatedHeader`, `AnimatedFooterReveal`, `AnimatedVelocity`, `AnimatedHorizontal`, `AnimatedScrollHighlight` | Un header qui se cache au scroll, un footer qui se révèle, une bande qui accélère avec le défilement |
| `carousel` | `AnimatedCarousel`, `AnimatedLightbox`, `AnimatedRuler` | Un carrousel ou un slider, une galerie de photos en plein écran |
| `gallery3d` | `AnimatedGallery` | Un coverflow, un anneau, une hélice ou une sphère de photos en 3D |
| `curtains` | `AnimatedCurtain` | Une transition entre onglets, étapes ou écrans |

Le pack `animate` gagne aussi `AnimatedOdometer` (des chiffres qui roulent
jusqu'à une nouvelle valeur, pour un prix ou un compte à rebours) et de
nouveaux presets d'entrée.

Trois règles valent pour tous, les mêmes que pour `<Animated>` :

- **Tout est visible sans le mouvement.** Sur une miniature, dans un export,
  avec « Sans animation » ou en mouvement réduit, chaque composant montre tout
  de suite son état final, complet : le contenu de l'onglet est là, la pile de
  toasts est en place, le carrousel montre sa première diapositive.
- **Le clavier et le doigt marchent aussi.** Onglets, carrousels, menus et
  piles de cartes se pilotent aux flèches et à Échap, et chaque geste a un
  bouton équivalent.
- **Aucune bibliothèque n'est requise.** Les packs sont écrits sur l'API Web
  Animations et React seul, si bien qu'un projet exporté les fait tourner tels
  quels (`src/components/ui/<pack>.jsx`).

### Des rideaux entre les écrans d'un Parcours

Dans un [prototype qui fonctionne](../flows.md), un lien peut jouer un rideau
pendant que l'écran suivant se charge : `<FlowLink to="checkout"
transition="iris-click">`, ou `MockyFlow.go('checkout', { transition: 'wipe' })`.
Le rideau se ferme, le lecteur de démo change d'écran, puis le rouvre une fois
le nouvel écran affiché. Sans animation, l'écran change d'un coup.

---

## Le vocabulaire de mouvement de Muse

Un dossier de design contient une section `## Motion Language` : une liste de
noms avec leurs descriptions. Elle n'est **pas** contraignante au sens du
registre — c'est de la direction artistique en prose, transmise au modèle dans le
préambule.

Le lien mécanique est ailleurs. Les jetons du dossier alimentent la liste courte
de capacités existante, via `selectCapabilities(text, museMarkdown || designMd)`.
Un dossier qui parle de mouvement fait donc naturellement retenir la capacité
`animate`, exactement comme le ferait un prompt qui en parlerait.

Aucune nouvelle sorte de capacité, et aucun nouveau chemin de code.
