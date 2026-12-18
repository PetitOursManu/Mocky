---
description: Auditer toutes les pages d’un projet selon une même grille tirée de son objectif. Un modèle de décision note les pages ; Muse explique ce que disent les notes.
badge: Nouveau
source_hash: 6a396d447b10
---

# Audit de projet et modèle de décision

Le panneau **Audit** a deux onglets. **Un écran** est le
[rapport SEO et accessibilité](seo-accessibility.md). **Le projet** examine
toutes les pages du projet selon une même grille : ce qui fonctionne, ce qui est
faible, ce qu’il faut corriger d’abord, et ce que vos modifications ont changé
depuis le dernier audit.

## Lancer un audit

1. Ouvrez **Audit** dans la barre d’outils du projet, puis l’onglet **Le projet**.
2. La première fois, écrivez l’**objectif** du projet en une phrase (« remplir la
   salle du festival le 14 juin, auprès des familles du quartier ») et les
   **éléments attendus**, un par ligne : une date, un lieu, un prix, des
   coordonnées, une mention légale. Les faits d’une campagne sont déjà repris.
3. **Lancez l’audit.** Muse écrit la grille de ce projet, chaque page est
   examinée selon cette grille, et Muse rassemble les résultats.
4. Après vos modifications, choisissez **Refaire l’audit avec la même grille**.
   Le rapport indique ce qui a changé depuis l’audit précédent, critère par
   critère. **Nouvelle grille** repart de zéro, et cet audit n’est pas comparé
   aux précédents.

Chaque constat renvoie aux pages qu’il concerne : un clic affiche la page sur le
canevas. Le projet garde sa grille et ses huit derniers audits.

## La grille

Six critères. Leurs noms restent les mêmes d’un projet à l’autre, pour que deux
audits puissent être comparés. Muse réécrit la question et ses cinq niveaux dans
les termes de ce projet.

| Critère | Examiné sur |
|---|---|
| Clarté de l’offre et des messages | chaque page |
| Organisation des informations et du parcours | chaque page |
| Respect du brief et de la charte | chaque page |
| Cohérence visuelle et éditoriale | l’ensemble des pages |
| Répétitions, contradictions et manques | l’ensemble des pages |
| Éléments attendus | l’ensemble des pages : quelle page montre chacun d’eux |

Une note va de 0 (le niveau le plus faible) à 4 (le meilleur). Chaque niveau est
une phrase, à lire dans **La grille**, sous les résultats.

## Ce que contient le rapport

- **Problèmes observés** : ce que les notes montrent de faible, de manquant ou
  d’incohérent, avec une priorité (P1 d’abord).
- **Améliorations prioritaires** : ce qu’il faut faire. Les constats et les
  recommandations forment deux listes séparées.
- **Points forts** : ce qui fonctionne.
- **Critères**, **éléments attendus** et **par page** : les notes qui
  fondent ces trois listes.

## Ce qu’un résultat ne dit pas

- **L’audit lit les textes et la structure des pages, pas leur rendu.** Les
  contrastes, les performances et les liens cassés demandent des outils dédiés.
  L’onglet **Un écran** couvre l’accessibilité.
- **Un élément non trouvé n’est pas forcément absent.** Le rapport écrit « non
  trouvé », jamais « manquant ».
- **Une note ne garantit pas l’efficacité d’une page.** Aucune note ne prédit
  les clics ni les ventes.
- **Un doute est affiché à côté de la note.** Quand la confiance du modèle est
  faible, le résultat indique « résultat incertain ». Quand personne n’a pu la
  mesurer, il indique « confiance non mesurée ».

## Le modèle de décision (administrateurs)

Un modèle de décision n’écrit pas. Il répond à des questions courtes et typées :
un oui ou un non, une note sur une échelle décrite en mots, une option parmi une
liste. Il répond vite, à bas coût, et indique son niveau de confiance. Mocky en
prend un en charge aujourd’hui : **Jev**, de [TypeSafe](https://docs.typesafe.ai).
TypeSafe le vend, ainsi que des passerelles qui le revendent avec la même API :

| Fournisseur | Clé | Modèle prérempli |
|---|---|---|
| TypeSafe | console.typesafe.ai | `jev-latest` |
| [OpenRouter](https://openrouter.ai/docs/guides/community/typesafe-sdk) | votre clé OpenRouter | `~typesafe/jev-latest` |
| [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/sdks-and-apis/typesafe) | une clé AI Gateway | `typesafe-ai/jev` |
| [Opper](https://opper.ai/typesafe/jev-1-14-0) | votre clé Opper (Jev y est « premium » : une carte doit être enregistrée) | `typesafe/jev-1.14.0` |
| Autre passerelle compatible System One | la clé de cette passerelle | à remplir, avec son adresse |

Configurez-le dans **Admin → Modèles de texte → Modèle de décision**. Choisissez le
fournisseur, collez sa clé d’API, enregistrez, puis **Testez**. Chaque
fournisseur garde sa propre adresse, son modèle et sa clé : passer de l’un à
l’autre ne fait rien perdre. Une clé ne quitte jamais le serveur et n’est plus
jamais affichée.

Quand un modèle de décision est configuré, il répond à toutes les évaluations de
l’audit. Le modèle de texte de Muse écrit toujours la grille et la synthèse.
Quand aucun n’est configuré, ou quand le modèle de décision échoue deux fois de
suite, le modèle de texte de Muse répond aux mêmes questions. L’audit fonctionne
dans les deux cas. La différence est la confiance : un modèle de texte ne sait
pas mesurer la sienne, et le rapport indique « confiance non mesurée ».

| | Avec un modèle de décision | Sans |
|---|---|---|
| Qui note les pages | le modèle de décision | le modèle de texte de Muse |
| Confiance | mesurée, affichée quand elle est faible | non mesurée |
| Qui écrit la grille et la synthèse | le modèle de texte de Muse | le modèle de texte de Muse |

Deux passes qui tranchaient déjà des questions oui/non s’en servent aussi :

- **[Polish](quality.md)** : les règles qu’une expression régulière ne peut pas
  trancher (trois cartes interchangeables, un en-tête sans idée propre…).
- **Le passage approfondi du [rapport SEO et accessibilité](seo-accessibility.md)** :
  un texte alternatif décrit-il son image, un titre décrit-il sa section.

Le modèle de décision tranche quelles questions échouent. Le modèle de texte de
Muse écrit ensuite une phrase pour chaque question en échec seulement, en nommant
l’élément qui montre le problème. Un écran qui passe tout ne coûte aucun appel au
modèle de texte. Le rapport indique quel modèle a tranché. Si le modèle de
décision ne répond pas, la passe se déroule comme avant, avec le modèle de texte
seul.

Qui y a accès :

- **Pas les comptes du plan gratuit**, ni ceux qui utilisent leur propre clé. Le
  modèle de décision est facturé à l’instance ([le plan gratuit](free-plan.md)).
  Leur modèle de texte répond à sa place.
- **Ses appels sont comptés** dans **Dépenses**, sous le fournisseur choisi.
  Le prix est celui qu’indique la passerelle quand elle l’indique (OpenRouter,
  Vercel), sinon le prix catalogue des jetons d’entrée (42 $ le milliard chez
  TypeSafe ; la sortie est gratuite). Une passerelle saisie à la main n’a pas de
  prix catalogue : ses appels sont comptés sans prix.
- **Les images sont désactivées.** TypeSafe présente encore la lecture d’images
  comme non prête pour la production, et l’audit n’en envoie pas.

## Le mode Auto du composeur

Quand l’instance a un modèle de décision, le composeur affiche deux modes
au-dessus de ses options : **Manuel** et **Auto**. Manuel est le composeur tel
qu’il a toujours été : vous réglez chaque option. En Auto, avant chaque nouvel
écran, le modèle de décision lit votre demande et choisit les options du
passage :

- **Muse**, **Créatif** et **Parcours** ([Motion Ultra](motion-ultra.md) et les
  [Créations](creations.md) ne sont pas demandés : ils sont toujours actifs) ;
- **Schémas**, sur un document qui n’en dessine que sur demande (un flyer, une
  affiche, un menu…) : si ses informations doivent être dessinées en schémas.
  Quand il répond oui sans être sûr du type d’écran, la fenêtre des dessins
  s’ouvre et vous demande `Papier` ou `Web` plutôt que de deviner ;
- **la vidéo au défilement** du visuel principal, sur une page : aucune, un clip
  gratuit, un film Motion (les photos de la page, animées) ou un film Motion
  Ultra (entièrement dessiné) — les deux films départagés par ce qu'est le
  sujet, un sujet qui se voit en photos ou un sujet qui se dessine — et un clip
  IA seulement comme une suggestion que vous confirmez (voir
  [Muse](muse/overview.md#la-vidéo-au-défilement)) ;
- **Nouvelle direction**, seulement quand le projet en a déjà une ;
- **le type d’écran**, quand vous n’en avez pas choisi : un flyer, une landing
  page, un post Instagram… — la liste du composeur. Il est retenu à partir de
  50 % ; en dessous, l’écran est fait sans type, comme en Manuel. Un type que
  vous avez choisi n’est jamais remis en question, pas plus que lorsque des
  captures d’un site décident de la forme.

Seules les options que le composeur pourrait activer sont posées : un document
n’a pas de parcours — et quand le type reste ouvert, tout ce que
l’une ou l’autre forme pourrait utiliser est posé, et ce que la forme choisie ne
peut pas utiliser est écarté. Chaque réponse est une probabilité du « oui » ;
une option est activée à partir de 50 %, ou de 60 % pour celles qui coûtent
plusieurs appels de plus (Parcours) ou qui réécrivent la direction. Le composeur affiche chaque décision et sa probabilité, et une
ligne sous l’écran dit ce qui a été activé.

Trois choses restent les vôtres :

- **Les images.** En Auto, elles partent des banques libres, et vous pouvez
  choisir **IA** (ou aucune) sans repasser en Manuel. Une image payante n’est
  jamais devinée.
- **La marque et les règles.** Elles sont celles du projet, pas une façon
  d’écrire un écran.
- **Vos réglages manuels.** Auto décide pour une génération et n’en modifie
  aucun : en revenant en Manuel, vous les retrouvez tels que vous les aviez
  laissés.

Auto concerne les nouveaux écrans. Quand des écrans sont sélectionnés, le
composeur affiche les options du mode Manuel : une modification garde celles de
son écran. Si le modèle de décision ne répond pas, le modèle de texte de Muse
choisit à sa place et la ligne le dit ; si aucun ne répond, l’écran est fait
avec vos réglages manuels. Les comptes du plan gratuit ou sur leur propre clé
ne voient pas Auto. Le mode est retenu par le navigateur ; Manuel est le mode
par défaut.

### Améliorer, en Auto

`Améliorer` interroge d’abord le modèle de décision, puis écrit le brief pour les
options choisies — le type, Muse, les schémas, le parcours — et les montre dans le
composeur. Générer ce brief tel quel garde les mêmes options ; changez un mot, ou le
type, et elles sont décidées à nouveau. En Manuel, `Améliorer` écrit pour les options
que vous avez réglées : la source des images, la marque, les règles du projet, le pli
et le reste.

## Ranger les projets

Chaque compte démarre avec trois dossiers — **Réseaux sociaux**, **Travail**,
**Perso** — nommés dans la langue de celui qui lit (renommez-en un et il garde
votre nom). Le modèle de décision y range les projets, et dans n'importe lequel
de vos propres dossiers :

- **Un nouveau projet se range seul** dès que son premier écran existe — avant, il
  n'a rien sur quoi être jugé. Seulement un projet créé à la racine (un projet
  créé dans un dossier est déjà là où son propriétaire le veut), une seule fois,
  et seulement sur un compte qui a un modèle de décision : personne ne l'a
  demandé, donc aucun modèle de texte ni aucune clé personnelle n'y est dépensé.
- **`Ranger automatiquement`**, à la racine de la page des projets, range ceux qui
  y sont encore — les douze plus récents — sur tout compte : le modèle de texte
  remplace le modèle de décision quand il n'y en a pas, comme pour toute décision.

Chaque projet est une question `choice` entre les dossiers et **aucun**. Ce qui
est lu : le nom du projet, la demande de son premier écran et les types de ses
écrans — jamais son code ; un dossier est proposé par son nom, l'endroit où il se
trouve et, pour un dossier par défaut, ce à quoi il sert. **« Aucun » l'emporte
au moindre doute** : un dossier demande une probabilité de 0,6, et un projet resté
à la racine se range facilement, quand un projet mal rangé est perdu. Le nom d'un
dossier passe par un jeu de caractères fermé, pour qu'il nomme un dossier et ne
dise rien d'autre (Q5).

## Depuis un assistant

Un assistant connecté par [MCP](mcp.md) appelle `audit_project`. Il utilise le
même moteur et la grille que garde le projet : son rapport se compare donc à
votre dernier audit. Il ne modifie rien : l’historique reste celui du panneau.
