---
source_hash: 8d09f52d863b
---

# Les forfaits : Gratuit, Standard, Plus

Chaque compte est sur l'un de trois forfaits. **Plus**, c'est ce qu'étaient tous
les comptes avant les forfaits : le modèle de texte de l'instance, ses
générateurs d'images et de vidéos, payés par celui qui détient les clés.
**Standard** est le même niveau payant, un cran en dessous — un administrateur
distingue les deux par les modèles proposés à chacun et par ce que chacun peut
dépenser. **Gratuit** ne coûte à l'instance que son propre matériel : son texte
passe par un modèle qui ne coûte rien, ses images et vidéos viennent des banques
libres, et les générateurs payants lui sont fermés.

Le forfait gratuit existe pour qu'une instance puisse ouvrir ses inscriptions à
des inconnus sans leur ouvrir son portefeuille. Les nouveaux comptes démarrent au
forfait gratuit par défaut ; un administrateur passe un compte à un autre forfait
d'un clic.

**Les comptes qui étaient « Standard » avant l'arrivée de Plus sont maintenant
Plus**, sans rien faire : un compte sur lequel aucun forfait n'est écrit se lit
Plus, et c'est le cas de tous. Un réglage « nouveaux comptes : standard »
enregistré à l'époque garde le sens qu'il avait, le niveau payant — Plus.

## Ce que peut faire un compte gratuit

| | Forfait gratuit | Forfaits Standard et Plus |
|---|---|---|
| Écrire des écrans, les modifier, les polir, corriger leur accessibilité, ajuster un document | Oui, avec le **modèle gratuit** — ou un modèle qu'un administrateur a coché pour **Gratuit** | Oui, avec le modèle de l'instance, ou un modèle proposé au forfait |
| Muse (direction artistique, dossier, inspiration en direct — activé par défaut) | Oui, avec le modèle gratuit, et sans la planche d'inspiration, qui est une image générée | Oui |
| Les images d'un écran | **Photos libres** (Pexels, Pixabay) et vos propres images | Générées ou libres, au choix |
| Les vidéos d'une séquence au défilement | **Vidéos libres** et vos propres vidéos | Générées ou libres |
| Images et vidéos générées par IA, variantes de film | **Non** — refusées par le serveur | Oui |
| Films écrits par un modèle (le moteur de rendu local) | **Motion** — les photos de la page, animées — là où la liste d'accès des films le permet (Admin → Motion Ultra). **Pas** le film Motion Ultra, celui qui est entièrement dessiné | Motion et Motion Ultra, selon cette liste |
| Un plafond quotidien | Oui, fixé par l'administrateur | Non |
| Des limites de dépense (par jour, semaine, mois) | Si l'administrateur en a fixé | Si l'administrateur en a fixé |

Tout ce que garde le forfait gratuit coûte du temps au serveur et rien d'autre : un
film est rendu par le moteur sur la même machine, une inspiration en direct fait
tourner le Chromium local. Ces fonctionnalités gardent leurs propres listes
d'accès.

## Mise en place

### 1. Un modèle qui ne coûte rien

**Admin → Modèles de texte → ③ Forfait gratuit.** C'est un
troisième profil à côté de la génération et de Muse, avec les mêmes fournisseurs.
Choisissez l'un de ceux-ci :

- un modèle **OpenRouter** dont l'identifiant finit par `:free`, avec une clé d'un
  compte qui n'a **aucun crédit** — une clé qui n'a rien à dépenser ne peut pas
  être facturée. Les modèles gratuits partagent une petite allocation quotidienne
  par clé : vérifiez les chiffres actuels sur la page d'OpenRouter ;
- une clé **Groq**, **Google Gemini** ou **Cerebras** d'un compte **sans moyen de
  paiement** — leurs offres gratuites sont limitées en débit plutôt que facturées ;
- un modèle qui tourne **sur le serveur lui-même**, via Ollama ou LM Studio
  (« Compatible OpenAI » avec une adresse `http://127.0.0.1:…`) : pas de clé, pas
  de facture, mais chaque génération occupe le processeur, et un serveur sans carte
  graphique écrit lentement.

Mocky garantit qu'un appel d'un compte gratuit n'atteint jamais le profil
**payant**. Que la clé mise dans le profil gratuit puisse être facturée, c'est
l'affaire du fournisseur — d'où le conseil ci-dessus, toujours « un compte qui n'a
rien à dépenser ».

**Laissé vide, le profil gratuit n'emprunte rien.** Les comptes gratuits utilisent
alors le fournisseur que chacun renseigne dans **Réglages**, avec sa propre clé —
ce qui ne coûte rien à l'instance non plus. Ils ne se rabattent jamais sur le
modèle payant.

### 2. Le forfait des nouveaux comptes

**Admin → Accès et forfaits → Forfait gratuit → Forfait des nouveaux comptes :** Gratuit,
Standard ou Plus. Gratuit par défaut. Il s'applique aux comptes créés par
« Se connecter avec Dashy » ou Kosmy Board, et aux comptes qu'un administrateur
crée (le formulaire de création a un champ **Forfait** qui démarre sur cette
valeur). **Une inscription publique est toujours un compte gratuit**, quoi que
dise ce réglage : les inscriptions ouvertes sont des inconnus, et le réglage vaut
pour les comptes dont quelqu'un s'est porté garant.

Le changer ne déplace jamais un compte qui existe déjà, et chaque compte créé
avant les forfaits est Plus. **Un administrateur reste au forfait Plus** — c'est
lui qui configure les modèles payants — sauf s'il essaie un autre forfait avec son
propre compte ([étape 4](#4-le-tester-avec-son-propre-compte)).

Pour déplacer un compte, ouvrez-le dans la liste des comptes (**Gérer**) et
choisissez son **Forfait** : Gratuit, Standard ou Plus. Cela prend effet à sa
requête suivante.

### 3. Le plafond quotidien

**Admin → Accès et forfaits → Forfait gratuit → Générations par jour.** Vingt par
défaut ; `0` veut dire illimité.

Ce qui compte pour **une génération** : un nouvel écran, une modification, un
polissage, une correction d'accessibilité, un ajustement à la page — chaque chose
qu'une personne a demandée et qui réécrit un écran. Les appels qui la servent (le
planificateur, une réparation, la lecture d'une capture, le choix d'une photo, le
dossier de Muse) ne comptent pas : un nouvel écran coûte une génération, pas
quatre.

Trois détails :

- **Ces autres appels ont quand même un plafond** — douze fois la limite — pour
  qu'un navigateur qui étiquetterait chaque appel comme un appel au planificateur
  rencontre quand même un mur. Un compte honnête ne le rencontre jamais.
- **Une fois les générations épuisées, tous les appels sont refusés**, comptés ou
  non : sinon le planificateur d'un nouvel écran tournerait sur la clé partagée
  juste avant que sa génération soit refusée.
- **Le compteur repart à minuit, heure du serveur**, et il est gardé sur disque
  (`free-quota.json`), pour qu'un redémarrage n'offre pas une nouvelle journée à
  tout le monde.

Le plafond ne s'applique qu'aux appels qui atteignent le modèle gratuit de
l'instance. Un compte gratuit qui utilise sa propre clé (aucun modèle gratuit
configuré, ou la sienne choisie dans Réglages plutôt que le modèle gratuit) ne
dépense le quota de personne d'autre que le sien.

### 4. Le tester avec son propre compte

**Admin → Accès et forfaits → Tester avec mon compte → Mon compte se comporte comme :
Gratuit** (ou Standard). Votre compte administrateur reçoit alors exactement ce que reçoit un
compte gratuit : le modèle gratuit écrit vos écrans, le plafond du jour compte vos
générations, les images viennent des banques libres, et les générateurs payants
vous refusent. C'est le moyen de juger un modèle gratuit avant d'ouvrir les
inscriptions, sans second compte avec lequel se connecter.

- Vous gardez l'administration. Un badge **Test : Gratuit** reste dans l'en-tête
  sur chaque page, et Réglages le dit aussi : un réglage oublié ne doit pas passer
  pour une instance en panne.
- En Standard, vous recevez les modèles et les limites de dépense de ce forfait —
  le moyen de vérifier ce qui est proposé à un compte Standard.
- C'est le réglage de votre compte seulement — personne ne peut l'activer pour
  quelqu'un d'autre, et passer un administrateur à un autre forfait est refusé.
  Remettez **Plus** au même endroit.
- Chaque changement est inscrit au journal d'audit.

### 5. Les modèles proposés à chaque forfait

**Admin → Modèles de texte → Modèles au choix.** Chaque modèle de la liste (huit au
plus) a une rangée de cases — **Gratuit**, **Standard**, **Plus** — et tous les
comptes d'un forfait coché peuvent le choisir, dans le composeur et dans Réglages.
On peut toujours nommer des comptes un par un à côté des cases, pour la personne
qui a besoin d'un modèle que son forfait n'a pas. Un modèle ne démarre coché pour
personne : il est facturé à l'instance.

Le forfait gratuit ne s'ouvre que par sa propre case, et rien d'autre : une liste
de comptes, ou « tout le monde », ne donne jamais un modèle payant à un compte
gratuit. Cocher **Gratuit** est signalé dans le formulaire, parce que c'est le seul
réglage qui permet à un compte qui ne paie rien d'atteindre un modèle facturé — le
plafond du jour et les limites de dépense s'appliquent toujours.

Chaque modèle prend aussi un **commentaire court**, affiché à côté de son nom pour
aider à choisir : *Haiku 5.5 — Basique*, *Opus 5.5 — Ultra*. Les modèles de
l'instance elle-même (le profil de génération et le gratuit) prennent aussi un nom
et un commentaire, pour que le menu ne s'ouvre pas sur un identifiant technique.

### 6. Les limites de dépense

**Admin → Accès et forfaits → Limites de dépense.** Ce qu'un compte peut coûter à
l'instance par jour, par semaine et par mois, en dollars, pour chaque forfait —
neuf chiffres dans un tableau. Une case vide, ou 0, veut dire pas de limite. Une
fois une limite atteinte, tout ce qui est facturé à l'instance est refusé à ce
compte jusqu'à la période suivante — les modèles de texte, les images et vidéos
générées — avec une phrase qui dit quelle limite et quand elle repart.

- Les limites sont comptées sur le registre d'**Admin → Dépenses** : la page et les
  refus disent toujours la même chose. Un appel sur un modèle **sans prix** dans le
  tableau de cette page compte pour zéro — donnez un prix à vos modèles (la page
  peut les récupérer).
- Le jour commence à minuit, la semaine le lundi, le mois le 1er, heure du serveur.
- La **clé personnelle** d'une personne n'est jamais comptée : ce n'est pas
  l'argent de l'instance.
- Un compte peut avoir **ses propres limites**, au-dessus de celles de son
  forfait : **Comptes → Gérer → Limites de dépense de ce compte**. Une case vide
  suit le forfait ; 0 retire la limite pour ce compte seulement.

## Ce que voit un compte gratuit

- **Réglages** s'ouvre sur une carte **Forfait gratuit** : ce que le forfait
  comprend, quel modèle répond, et combien de générations il reste aujourd'hui —
  ou, sans modèle gratuit sur l'instance, une note qui demande son propre
  fournisseur plus bas.
- Le choix **Images** du composeur ne propose que **Libres** et **Aucune** : les
  images viennent des banques libres ou de nulle part, et la porte IA de l'image
  d'un document est fermée.
- Quand la journée est épuisée, une génération échoue avec : *« Limite du jour
  atteinte : le forfait gratuit permet N générations par jour. Le compteur repart
  à minuit. »*
- Le choix **Vidéo** de Muse et le panneau Motion proposent **Motion** et pas
  **Motion Ultra** : des deux films qu'un modèle écrit, le forfait gratuit a
  celui qui est fait des photos de la page.
- Un générateur payant atteint malgré tout (le sélecteur d'images, les variantes
  d'un film) répond par une phrase qui dit qu'il n'est pas disponible avec le
  forfait gratuit.
- **À la première connexion**, une courte fenêtre dit que c'est un compte gratuit
  et que **des ralentissements sont possibles** : le modèle gratuit est partagé, et
  un fournisseur chargé répond tard ou demande un second essai. Elle donne aussi le
  plafond du jour et l'origine des images. Elle s'affiche une fois par compte, pas
  une fois par navigateur.

## Ce que voit chaque compte

- **Son forfait, dès la page d'accueil** : une étiquette à côté du titre des
  projets et dans la barre du haut — *Forfait Gratuit*, *Forfait Standard*,
  *Forfait Plus* — avec ce qu'il veut dire dans son infobulle.
- **Réglages** nomme le forfait et — là où un administrateur a fixé une limite de
  dépense — ce qui en est dépensé aujourd'hui, cette semaine ou ce mois-ci.
  Seulement les périodes limitées : un compte qui n'en a pas n'apprend rien de ce
  qu'il coûte.
- Le **menu des modèles** montre le nom et le commentaire de chaque modèle
  (*Opus 5.5 — Ultra*).
- Une limite de dépense atteinte répond : *« Limite de dépense atteinte : votre
  compte peut dépenser 5 $ par jour. Le compteur repart à minuit. Un
  administrateur peut la relever. »*

## Comment c'est garanti

Tout est décidé **sur le serveur, à partir du compte**, jamais à partir de ce que
dit le navigateur. Les règles sont écrites sous forme d'invariants
[F1 à F6](architecture/invariants.md#serie-f-le-forfait-gratuit) ; en bref :

- chaque route qui choisit un modèle de texte pour quelqu'un passe par une seule
  fonction, `textTargetFor`, qui répond, au forfait gratuit, le profil gratuit ou
  rien ;
- les générateurs payants (`/api/images/generate`, `/api/videos/generate`,
  `/api/video/variants`) refusent un compte gratuit dès l'entrée, avec
  `code: "free-plan"` ;
- la composition d'un film (`/api/video/free/compose`) lui refuse le film
  dessiné (`look: "ultra"`) avec le même code, et `/api/video/status` répond
  `ultraFilm: false` pour qu'aucun panneau ne le propose. La porte est la
  composition parce que c'est le seul appel à qui l'on dit quel film écrire :
  une scène déjà écrite ne dit pas ce qu'on lui avait demandé d'être ;
- le plafond répond `429` avec `code: "free-quota"` ;
- une limite de dépense répond `429` avec `code: "spend-limit"` et la période,
  au proxy du modèle, devant les générateurs payants et devant les routes du
  serveur qui appellent un modèle (Muse, films) — ces dernières seulement quand le
  modèle de l'instance répond, jamais sur la clé personnelle.

`server/plan-routes.test.js` le prouve sur un vrai serveur : deux faux
fournisseurs en boucle locale, l'un pour le modèle payant et l'autre pour le
modèle gratuit, et le compte de ce que chacun a reçu.

## Limites

- **Avec `npm run dev`, Vite sert lui-même le proxy vers le modèle**, sans
  comptes : le forfait ne s'applique pas aux générations dans ce mode. Vérifiez le
  forfait gratuit sur un build de production — la même réserve que pour
  [le tableau de bord d'administration](admin-dashboard.md).
- Le forfait ne rend pas une clé gratuite. Voir
  [l'étape 1](#1-un-modele-qui-ne-coute-rien).
- Des inscriptions ouvertes invitent à créer plusieurs comptes pour avoir plusieurs
  journées. Le plafond est une règle d'équité entre comptes honnêtes, pas un mur
  contre un compte déterminé ; fermer les inscriptions, si.
