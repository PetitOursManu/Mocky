---
description: En mode Libre, le modèle écrit ses propres styles, animations, SVG et dessins sur canvas au lieu de choisir dans les catalogues de Mocky. L’aperçu reste isolé de la même façon.
badge: Nouveau
source_hash: 035fb0c91f46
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

Un administrateur décide, dans **Admin → Comptes → Mode Libre**. La liste est
vide au départ, et un administrateur n’a pas le mode par son seul rôle :
ajoutez-vous pour l’utiliser. Choisir **Tous les comptes** l’ouvre à tout le
monde.

Pour un compte de la liste, le mode Libre est **activé par défaut** dans chaque
projet. L’interrupteur **Libre** du composeur, parmi les aides à la génération,
le coupe pour un projet. Il vaut pour les nouveaux écrans ; un écran garde la
façon dont il a été fait.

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

Un écran Libre porte un badge **Libre** sur le canevas. Ses vignettes et ses
exports sont faits par la même capture que les autres écrans, qui ne dessine pas
encore tout ce qu’une page Libre peut utiliser : WebGL, les filtres CSS, les
filtres d’arrière-plan et les modes de fusion peuvent sortir un peu différents
de l’aperçu. La boîte de téléchargement d’un document le dit quand la page en
utilise un. Une capture prise par un vrai navigateur est prévue.

## Les corrections

Le polissage, la correction d’accessibilité, l’ajustement et la correction de la
comparaison des tailles savent que les styles propres de la page font partie de
son design. Une de ces passes dont la réponse retirerait un bloc `<style>` ou
une keyframe est refusée, et l’écran ne change pas. Une modification que vous
demandez peut retirer une animation — c’est peut-être exactement ce que vous
vouliez — : elle est gardée, avec un avis, et **Revenir à la version
précédente** remet l’ancienne. Le polissage signale, sans les corriger, les
effets qu’une page Libre a écrits exprès : vitres dépolies, titres en dégradé,
halos, une courbe d’animation qui dépasse avant de se poser.
