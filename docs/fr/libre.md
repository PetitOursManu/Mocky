---
description: En mode Libre, le modèle écrit ses propres styles, animations, SVG et dessins sur canvas au lieu de choisir dans les catalogues de Mocky. L’aperçu reste isolé de la même façon.
badge: Nouveau
source_hash: 7e9f8e3002f2
---

# Le mode Libre

Les animations, les scènes 3D, les schémas et les formes d’images de Mocky sont
des catalogues : le modèle nomme une entrée et un composant écrit à la main la
dessine. Cela garde les pages sûres et cohérentes, et cela les fait aussi se
ressembler. En mode **Libre**, le modèle peut écrire ce que les catalogues ne
savent pas dire : son propre CSS, ses propres keyframes, du SVG en ligne et du
dessin sur un `<canvas>`. Les catalogues restent disponibles, comme des
raccourcis.

## Qui y a accès

**Tous les comptes, toujours** — depuis 2026-11-29. Toute fonctionnalité pilotée
par un modèle doit le laisser créer ce qu’il veut, s’il le veut : il n’y a plus de
liste dans l’Admin ni d’interrupteur dans le composeur. Les catalogues restent,
comme raccourcis que le modèle prend quand ils conviennent. Un écran fait avant
garde la façon dont il a été fait.

## Ce qui change

- Le modèle peut écrire un bloc `<style>` par écran, avec des `@keyframes`, des
  propriétés personnalisées, des dégradés, des masques, des filtres, des modes
  de fusion et des animations liées au défilement. Tailwind sert toujours à la
  mise en page et aux espacements.
- Il peut dessiner illustrations, motifs et décors en SVG, et animer un
  `<canvas>`. Les icônes viennent toujours du jeu d’icônes de Mocky.
- Il peut importer sept bibliothèques par leur nom : **three** (le cœur, sans
  les extensions comme les contrôles ou les chargeurs), **Motion**, **d3**,
  **lottie-web** (avec l’animation écrite dans la page : aucun fichier ne peut
  être téléchargé), **rough.js**, **OGL** et **Lenis**. Tout autre import est
  retiré. Chacune n’est chargée que par un écran qui l’importe.

### Les personnages

Quand une demande veut une personne, une mascotte ou un animal dessinés, le modèle
reçoit une marche à suivre et un modèle dessiné dont partir : les proportions, des
membres construits sur des articulations plutôt que tracés, l’ordre de peinture, un
visage en cinq traits, et ce qu’il faut vérifier avant de finir. Dites *personnage*,
*mascotte* ou *dessine un chat*, et ce que la figure est en train de faire : une
action donne une pose, un adjectif non.

## Ce qui ne change pas

L’aperçu est isolé exactement comme pour n’importe quel écran : une frame en bac
à sable, sans accès à votre compte, sans accès au réseau depuis la page, et des
scripts uniquement servis par Mocky. Le mode Libre change ce à quoi un écran
peut ressembler, pas ce qu’il peut atteindre.

## 3D et WebGL

Un navigateur ne garde qu’environ seize contextes WebGL vivants et tue sans
prévenir le plus ancien au-delà ; une scène écrite par le modèle est donc
rationnée comme les préréglages `<Scene3D>` : une seule scène vivante par écran,
et seulement sur les écrans à qui le canevas l’accorde (ceux que vous regardez).
Toutes les autres scènes se dessinent une fois puis restent une image fixe
d’elles-mêmes jusqu’à leur tour. Le modèle a pour consigne de dessiner en boucle,
pour qu’une scène reparte quand elle est rendue.

## Scènes de film libres

Depuis 2026-11-29 les scènes libres ne sont plus réservées à Libre : tout compte
qui exporte des films les a (voir [Export vidéo](video-export.md#free-scenes)).

Avec l’export de films en plus, le panneau Motion Ultra s’ouvre sur son onglet
**Motion Ultra** (un film entièrement dessiné ; **Motion**, à côté, est fait
des images de l’écran) : le modèle réalise lui-même une scène de film — canvas,
SVG, CSS animé, et les dessins de Mocky grâce à son kit —,
vous la voyez jouer dans un aperçu en bac à sable, et le worker de rendu la filme
image par image dans un bac à sable sans réseau. De deux à vingt secondes, une
scène ; le détail est dans [Export vidéo](video-export.md#free-scenes).

## Images fixes, captures et animations réduites

Une animation écrite à la main ne connaît pas les états figés de Mocky, alors
Mocky les tient pour elle. Avec **Sans animation**, quand le lecteur a demandé à
réduire les animations, et dans chaque vignette et chaque export, la page est
tenue au repos : chaque animation et chaque transition sautent à leur fin, une
boucle sur canvas s’arrête après quelques images, et les vidéos sont mises en
pause. Le modèle a pour consigne de faire de la fin de chaque animation l’état
fini et lisible.

## Garder les bibliothèques à jour

Les bibliothèques sont des fichiers sur le serveur de Mocky, épinglés par leur
empreinte : rien n’est téléchargé ailleurs quand un écran s’affiche. Chaque
semaine, une tâche sur GitHub passe d3, lottie-web, rough.js, OGL et Lenis à
leur dernière version, contrôle chaque licence, lance les tests et la
construction, et ouvre une pull request. Elle ne fusionne jamais : c’est une
personne qui le fait. three et Motion servent aussi aux composants de Mocky et
sont mis à jour à la main. Pour que la tâche puisse ouvrir sa pull request, le
dépôt doit l’autoriser : *Settings → Actions → General → Allow GitHub Actions
to create and approve pull requests*.

## Vignettes et exports

Un écran Libre porte un badge **Libre** sur le canevas. Quand l’instance fait
tourner le navigateur sans interface qu’utilise la connexion des assistants de
Mocky (une adresse HTTPS et un Chromium dans l’image), la **vignette** d’un écran
Libre est prise par ce navigateur : WebGL, les filtres, les modes de fusion et le
texte découpé dans un dégradé sortent comme dans l’aperçu. Cela prend quelques
secondes en arrière-plan (environ six pour la première, quatre pour les
suivantes, rien pour un écran qui n’a pas changé). Sans ce navigateur, la
vignette est dessinée comme celle de n’importe quel écran et peut différer un
peu. Sur un serveur sans carte graphique, ce navigateur dessine la 3D avec son
rendu logiciel, SwiftShader ; un administrateur peut le couper avec
`MOCKY_RUNNER_SWIFTSHADER=0` ([Déploiement](deployment.md)), et les scènes 3D
laissent alors leur place vide dans la vignette native.

Les **exports** d’un document sont toujours dessinés par la capture habituelle
de Mocky, qui ne peint pas tout ce qu’une page Libre peut utiliser ; la boîte de
téléchargement le dit quand la page utilise un de ces effets.

## Les corrections

Sur un écran Libre, le polissage **mesure aussi la page rendue** : du contenu
coupé par le bord ou qui fait défiler la page de côté, des textes dessinés les
uns sur les autres, et du texte sous son contraste sur les pixels réellement
derrière lui. Chacun devient un constat que le polissage corrige, puis mesure à
nouveau. Le contraste n’est pas mesuré — et le rapport le dit — quand la page
utilise un effet que le rendu de mesure ne sait pas peindre.

Le polissage, la correction d’accessibilité, l’ajustement et la correction de la
comparaison des tailles savent que les styles propres de la page font partie de
son design. Une de ces passes dont la réponse retirerait un bloc `<style>` ou
une keyframe est refusée, et l’écran ne change pas. Une modification que vous
demandez peut retirer une animation — c’est peut-être exactement ce que vous
vouliez — : elle est gardée, avec un avis, et **Revenir à la version
précédente** remet l’ancienne. Le polissage signale, sans les corriger, les
effets qu’une page Libre a écrits exprès : vitres dépolies, titres en dégradé,
halos, une courbe d’animation qui dépasse avant de se poser.
