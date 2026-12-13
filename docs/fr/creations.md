---
description: Quand Mocky n’a pas le cadre, l’animation, la transition ou l’élément demandé, le modèle peut le créer. Chaque création est contrôlée avant d’être gardée.
badge: Nouveau
source_hash: 3ae1ffb2b9fd
---

# Créations

Les cadres, les animations et les composants de Mocky sont des catalogues écrits
à la main et testés une fois. Il arrive que ce que vous demandez n’y soit pas.
Le modèle peut alors fabriquer la pièce manquante, et vos prochains écrans
peuvent la réutiliser.

C’est **toujours actif** — il n’y a pas d’interrupteur (depuis 2026-11). Cela
ajoute un appel au modèle par nouvel écran, et une relecture par création. La
plupart des écrans n’ont besoin de rien et ne créent rien. Une capture à
reproduire, un document et un écran écrit par un assistant n’y passent pas.

## Ce qui peut être créé

| Type | Ce que le modèle écrit | Ce qui l’entoure |
|---|---|---|
| Cadre | Un tracé SVG | Le composant de Mocky, sous forme de masque |
| Animation | Des étapes, sous forme de données | Le composant de Mocky |
| Transition | Deux états, sous forme de données | Le composant de Mocky |
| Élément | Un composant React | Rien : c’est le seul type qui soit du code |

Les films ne sont pas concernés. Un film Motion Ultra se calcule sur le serveur,
et du code écrit par un modèle n’y est pas exécuté.

Ne l’est pas non plus ce que Mocky dessine déjà : un schéma ou une infographie,
un schéma que le visiteur manipule, une figure technique, un plan de quartier,
une carte pop-up. Ces dessins sont faits par les composants de Mocky, à partir
du contenu de la page et dans ses couleurs ; un second, fabriqué ici, serait une
copie plus grossière à côté du premier. Une proposition qui en est un n’est pas
fabriquée, et une notice le dit. Sur un écran dont la demande réclame l’un de
ces dessins, aucun élément n’est fabriqué ni proposé — les cadres, les
animations et les transitions le restent.

## Ce qui se passe avant d’en garder une

1. **Des règles, sans aucun modèle.** Un tracé ne peut contenir que des commandes
   de tracé, une valeur CSS ne peut ni contenir une adresse ni fermer sa règle. Un
   élément est lu par un analyseur et refusé s’il touche à quoi que ce soit hors
   d’une courte liste autorisée : ni réseau, ni cookies ou stockage, ni `eval`,
   ni accès à la page qui l’entoure.
2. **Un vrai rendu**, dans le même bac à sable qu’un aperçu. Il doit se monter sans
   erreur.
3. **Une relecture indépendante.** Un appel au modèle à part, sans rien de votre
   conversation ni de votre demande : seulement le code, débarrassé de ses
   commentaires, et la question de savoir s’il est malveillant ou défaillant.

Une création qui échoue à l’une de ces étapes est écartée, et l’écran est généré
sans elle. Une relecture en erreur, ou dont la réponse est illisible, vaut refus.

## Sur un écran Libre

Un écran [Libre](libre.md) peut déjà écrire ses propres styles, son SVG et son
canvas, et il tourne dans le même bac à sable que tous les écrans. Une création
faite pour lui n’a donc pas besoin de l’accord de la relecture pour servir **cet
écran-là** : quand la relecture ne peut pas répondre, ou juge la création
bancale, l’écran l’utilise quand même, et un avis dit qu’elle a été faite pour
cet écran seulement. Elle n’entre **pas** dans votre bibliothèque — ce qui est
proposé aux écrans suivants reste uniquement ce que la relecture a approuvé. Une
création que la relecture juge malveillante n’est jamais utilisée, Libre ou non,
et les règles puis le rendu d’essai passent toujours avant.

## Ce contre quoi cela protège, et ce contre quoi non

La protection, c’est le bac à sable de l’aperçu : le code généré ne peut ni lire
votre compte ni atteindre le réseau, qu’il ait été relu ou non. Les contrôles
ci-dessus sont une seconde couche, et ni des règles ni un modèle ne peuvent
prouver qu’un code est inoffensif.

Vos créations n’appartiennent qu’à vous : aucun autre compte de l’instance ne les
voit.

## Les retrouver

**Média → Créations** liste ce qui a été gardé, avec un aperçu, le code et l’avis
de la relecture. En supprimer une ne change pas les écrans qui l’utilisent déjà :
chaque écran garde sa propre copie.
