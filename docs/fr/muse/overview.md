---
source_hash: 6a314078734a
---

# Vue d'ensemble de Muse

## Le problème que Muse résout

Demandez à un modèle « une landing page moderne pour un gestionnaire de tâches »
et vous obtenez toujours la même page. Un dégradé violet vers bleu sur fond
sombre, un titre centré, un sous-titre, deux boutons, trois cartes identiques
avec des icônes génériques, et un bandeau de logos gris marqué « Trusted by ».

Ce n'est pas un défaut d'affichage. C'est le centre de gravité des données
d'entraînement.

**Muse déplace ce centre de gravité.** Il est **activé par défaut** : avant
d'écrire l'écran, Mocky construit une **direction artistique**, puis génère
l'écran à partir d'elle plutôt qu'à partir du prompt nu. L'interrupteur `Muse`
à côté du prompt le désactive, et désactivé veut dire la génération simple, à
l'octet près (invariant M1).

| Sans Muse | Avec Muse |
|---|---|
| Le modèle invente une palette | Une palette cohérente, dont on sait d'où elle vient |
| De la copie générique, souvent en anglais | De la vraie copie, dans la langue de la demande |
| Aucune image, ou des aplats de couleur | Des images faites ou trouvées pour la page, servies depuis l'origine de Mocky |
| Aucune trace du raisonnement | Un `DESIGN-DOSSIER.md` qui cite ce qui a inspiré quoi |
| Rien n'empêche les clichés | Une liste noire versionnée et une passe d'autocritique |

Muse a besoin du back-end. En mode `localStorage` pur, l'interrupteur est masqué :
il ne doit jamais *sembler* fonctionner tout en ne faisant rien.

Le panneau Muse pose ses questions en lignes titrées, chacune disant ce qu'elle
fait : `Inspiration` (les liens que vous voulez faire regarder — une page, ou une
image dont s'inspirer ; facultatif, puisque Muse cherche toujours des références
en direct), `Vos images` (choisies
dans la bibliothèque, chacune cochée selon ce à quoi elle sert), `Images à
créer` (`Auto` · `1` · `2` · `3` · `4`) et, quand votre compte y a droit,
`Vidéo`. En dessous, l'étape où en est le passage et le moodboard du dossier.

Un navigateur qui avait enregistré les réglages de Muse avant qu'il soit activé
par défaut les relit comme **activés**, une fois : ce `désactivé` enregistré
était l'ancien défaut, pas un choix de quelqu'un. Le désactiver ensuite est
conservé comme n'importe quel réglage.

---

## Les quatre étapes

Muse est un pipeline **côté serveur**, exposé par `POST /api/muse/dossier` et
orchestré par `server/muse/inspire/engine.js`.

| # | Étape | Appels au modèle | Facultative ? |
|---|---|---|---|
| 1 | **Discover** — rassembler l'inspiration | Aucun | Tourne à chaque passage de Muse ; sautée quand le serveur n'a pas de récupérateur de pages |
| 2 | **Distill** — transformer les pages en vocabulaire | Un par page, 6 au maximum | Ne tourne que si Discover a trouvé quelque chose |
| 3 | **Dossier** — écrire la direction artistique | Un, avec une seconde tentative | Non, mais dégrade vers un dossier déterministe |
| 4 | **Refine** — autocritique | Une note, au plus une révision | Oui |

### 1. Discover

La demande est classée en étiquettes — `landing`, `saas`, `restaurant`,
`fintech`, etc. — par simple correspondance de mots-clés. **Aucun appel au
modèle**, donc c'est testable et ça marche hors ligne.

Ces étiquettes sélectionnent des galeries dans un registre choisi à la main
(`sources.json`, qu'un administrateur peut modifier dans Admin → Sources d'inspiration),
et les URL collées par l'utilisateur s'y ajoutent. **Les URL de
l'utilisateur passent en premier** : ses propres références obtiennent toujours
une place dans le quota.

Les pages sont visitées par **le Chromium de Mocky**, qui rapporte leur texte, leurs
couleurs, polices, échelle typographique, espacements, angles, ombres et mouvements
mesurés, et une capture pour un modèle qui sait voir. Le
panneau dit de chaque site s'il a été lu, et sinon pourquoi
([détails](inspiration-engine.md#chaque-site-a-t-il-été-lu)). `fetcher-mcp`, un
serveur MCP local, prend le relais là où il n'y a pas de Chromium.

Cette étape **n'est plus un choix** : elle tourne chaque fois que Muse tourne.
Elle attendait une case « inspiration live », désactivée par défaut, si bien
qu'un passage que personne n'avait réglé écrivait à partir des seuls patterns
hors ligne. Le panneau ne demande plus que les liens que vous voulez faire
regarder. Le serveur saute toujours l'étape quand il n'a pas de récupérateur à
lancer — pas de Chromium, pas de serveur MCP — et Muse passe alors directement
au dossier en utilisant sa bibliothèque de patterns hors ligne.

### 2. Distill

Chaque page devient une *InspirationCard* structurée : une palette de six
couleurs au maximum, des adjectifs de style, une sensation typographique, une
grammaire de mise en page, des notes de mouvement, un ton de contenu, et des
clichés à éviter.

L'instruction est explicite : extraire du **vocabulaire et de la grammaire
structurelle**, jamais copier un design, un titre ou un visuel précis. Si un
champ permettait d'identifier une source exacte, il doit être généralisé.

### 3. Dossier

Le **dossier de design** est un **sur-ensemble strict de `DESIGN.md`**. Sa
section `## Tokens` utilise exactement le format de `DESIGN.md`, ce qui laisse
`src/lib/design.ts`, `designTokens.ts` et toute la chaîne d'export fonctionner
sans modification.

Autour, Muse ajoute :

| Section | Contenu |
|---|---|
| `## Product` | Comment le produit s'**appelle** — le logotype que porte chaque écran. `required` dans le schéma remis au modèle, et non facultatif : laissé facultatif, il était tout simplement omis, car un modèle satisfait un schéma, il n'offre rien au-delà |
| `## Concept` | Deux ou trois phrases de direction artistique **précise**. « Moderne, propre, professionnel » est banni |
| `## References` | Quelle référence ou quel pattern a motivé quel choix |
| `## Tokens` | Une palette de 6 à 8 couleurs, la typographie, le rayon des angles — au format `DESIGN.md` |
| `## Layout Grammar` | Les règles de composition |
| `## Motion Language` | Le vocabulaire de mouvement |
| `## Voice & Copy` | Titre, sous-titre, trois arguments, libellés de boutons, pied de page — **dans la langue de la demande** |
| `## Imagery Plan` | Les emplacements d'images, chacun avec un prompt de génération prêt à l'emploi |
| `## Forbidden` | Les clichés à éviter, pour **ce** projet |

Demander au modèle de **citer** ce qui a motivé chaque choix n'est pas
décoratif : la traçabilité est une pression vers l'originalité.

### 4. Refine

Un appel de modèle bon marché note le dossier et le révise **au plus une fois**.
C'est facultatif, silencieux en cas d'échec, et ça ne bloque jamais.

Le résultat est rendu en `DESIGN-DOSSIER.md` puis injecté dans la génération
comme `extraSystem` — **exactement là où `DESIGN.md` allait déjà** (invariant
M1).

L'emplacement est le même, mais les deux documents ont des durées de vie
opposées, et rien ne le disait pendant longtemps : `DESIGN.md` est un document
que l'utilisateur conserve, tandis qu'un dossier était réécrit à chaque
génération. Un projet accumulait donc une langue visuelle par écran. Le dossier
est désormais une direction **candidate** plutôt que l'autorité —
`resolveDirection` garde le premier et écarte les suivants, ceux-ci n'existant
plus que pour leur plan d'imagerie, la seule partie d'un dossier qui ait jamais
été légitimement propre à un écran. Voir [D11](../adr/001-muse.md).

Le détail complet est dans la page
[moteur d'inspiration](inspiration-engine.md).

---

## Trois directions au choix

:::why
Un dossier est une réponse, et quelqu’un qui ne sait pas encore ce qu’il veut
l’apprend en comparant. Trois directions de trois écoles, côte à côte, lui
donnent de quoi comparer avant de dépenser un seul écran.
:::

**Trois directions** (une tuile sur un projet vide, une option sous **Style**
dans le compositeur du projet) demande à Muse trois directions artistiques pour
la demande, chacune d’une école de design différente, montrées côte à côte : la
maquette qu’a chaque design enregistré, les deux polices dessinées en
elles-mêmes, la palette. Rien n’est généré tant qu’aucune n’est choisie ;
choisir en fait la direction du projet, exactement comme un dossier, et les
écrans suivants la suivent.

- **Elles sont faites pour différer.** Muse doit proposer un fond sombre et un
  fond clair, trois accents et trois polices de titre, et le serveur mesure le
  résultat : une proposition qui ressemble à une autre (même fond, accent
  proche, même police) est écartée et le modèle interrogé à nouveau, plutôt que
  présentée comme un choix qui n’en est pas un.
- **Elles évitent vos autres projets.** Les palettes et les polices des
  directions de vos autres projets sont envoyées avec la demande, comme le
  relevé de ce à quoi votre travail ressemble déjà, et Muse doit proposer autre
  chose. Lues dans les projets eux-mêmes, jamais enregistrées une deuxième fois.
- **Elles arrivent toujours.** Sans modèle, ou si le modèle échoue, les trois
  viennent de la bibliothèque de styles de Muse — le style le plus proche de la
  demande et les deux plus éloignés de lui — et le dialogue le dit.

Un appel au modèle, compté comme un dossier (et sur le quota quotidien de
l’offre gratuite).

## Comment le dossier pilote la génération

`buildMusePreamble()`, dans `src/lib/muse.ts`, transforme le dossier en
préambule. Trois ajouts au Markdown brut méritent d'être expliqués, parce que
chacun corrige un échec observé.

### La palette, réécrite en classes

Le dossier liste déjà ses couleurs, en hexadécimal, en prose, au milieu d'un long
bloc Markdown. Deux choses tournaient mal à chaque fois.

Les règles de base nommaient des familles Tailwind concrètes — « slate, indigo,
emerald, amber, rose » — ce qui est une instruction bien plus applicable qu'une
liste de valeurs hexadécimales. Et rien ne disait **comment** appliquer une
valeur hexadécimale avec Tailwind.

Le modèle retombait donc tranquillement sur indigo-et-slate, et les écrans
ignoraient la direction artistique.

Le correctif réécrit chaque couleur sous forme de classes à copier :

```
- Accent (primary): #cc4b2f → bg-[#cc4b2f] · text-[#cc4b2f] · border-[#cc4b2f]
```

Il n'y a plus rien à traduire, et l'instruction est maintenant plus concrète que
celle qu'elle doit remplacer.

### Le rayon, énoncé sans échappatoire

> RADIUS — utilisez `rounded-none` comme traitement d'angle partout, **y compris
> quand cela veut dire des angles droits**. Ne l'adoucissez pas.

Avec `rounded-none`, un modèle arrondira quand même les angles « pour faire plus
moderne » si la phrase lui laisse la moindre marge.

### La séquence au défilement, énoncée en premier

Elle vient **avant** les images et en termes plus forts, parce qu'elle décide de
la **forme** de l'écran au lieu de remplir un emplacement. Le visuel principal
cesse d'être un bloc contenant une image pour devenir une section fixée que le
visiteur traverse en défilant.

Un modèle informé en passant écrit un visuel principal normal et pose
`<ScrollSequence>` quelque part plus bas dans la page — le seul endroit où
l'effet ne peut pas fonctionner.

---

## Les images : celles de la page, et la planche de Muse

![La bibliothèque Média](../../assets/06-media.png)

*Chaque image produite par Muse arrive dans la bibliothèque Média, partagée entre les projets et cherchable par la demande qui l’a créée.*

Une image peut faire deux métiers : être **dans** la page, ou être **regardée**
par le modèle comme référence de direction artistique — palette, lumière,
composition — sans jamais être posée. Jusqu'en octobre 2026, un seul sélecteur
du panneau Muse, `Image générée` · `Contenu` / `Inspiration` / `Les deux`,
demandait à quoi servait l'unique image générée. On ne savait pas dire ce que ferait
chaque réponse, et `Inspiration` voulait dire, sans le dire, une page sans
aucune image. Les deux métiers sont donc désormais deux images, et le sélecteur
a disparu.

**La planche d'inspiration de Muse.** Chaque fois que les images de la page sont
**générées** (`Images · IA`), Muse peint aussi une planche à lui : regardée par
le modèle, jamais insérée. Elle n'est pas faite quand le modèle ne voit pas les
images (personne ne pourrait la regarder), quand Motion Ultra est actif (sa
série est prévue comme une seule prise de vue), ni quand vous avez apporté une
référence à vous (la vôtre est la planche). Une génération de plus sur certains
passages — décidé avec l'utilisateur : plus simple vaut mieux que moins cher
ici. Elle passe par le profil d'image `inspiration`.

**Les images de la page.** La ligne `Images dans l’écran` du panneau Muse dit combien
Muse en ajoute à la page, d'où qu'elles viennent selon le choix `Images` du composer — générées par le modèle d'images ou photos libres : `Auto` · `1` · `2` · `3` · `4`. `Auto`, c'est une
image générée, ou jusqu'à trois photos libres — et aucune quand des images de la
bibliothèque que vous avez choisies couvrent déjà la page. Un nombre au-delà de
ce que le dossier a prévu reprend ses sujets sous un autre angle plutôt que d'en
inventer un qu'il n'a pas prévu.

**Vos propres images.** Une image choisie dans la bibliothèque porte deux cases,
dans la note de sélection de la bibliothèque et dans la ligne `Vos images` du
panneau Muse :

| Cochée | L'image est… | Vision requise ? |
|---|---|---|
| `Dans le projet` (par défaut) | posée dans l'écran dans une `<img>`, avant toute nouvelle image | Non |
| `Inspiration` | montrée à Muse et au modèle comme référence d'ambiance, **jamais** posée — et elle remplace la planche de Muse | Oui |
| les deux | montrée **et** posée : le modèle compose autour de l'image même que la page insère | Oui |

Décocher les deux retire l'image de la sélection. Sur un modèle sans vision, une
référence est écartée pour **ce passage-là**, et une image cochée pour les deux
va quand même dans la page.

**Une image par lien.** Un lien du champ `Inspiration` qui mène directement à
une image — le `.jpg` d'un flyer, le `.png` d'une carte — est lu comme une
inspiration, le rôle d'une image de la bibliothèque cochée `Inspiration`. Le
lecteur de pages de Muse garde le texte d'une page, et une image n'en a pas :
elle revenait vide, et le dossier s'écrivait comme si aucun lien n'avait été
donné. Désormais le serveur récupère l'image une fois
(`POST /api/muse/linked-image`) et n'en garde rien ; le navigateur mesure sa
palette et, quand le modèle voit les images, envoie l'image elle-même. Le dossier
la reçoit comme **référence**, pas comme visuel principal : ses couleurs (sauf si
votre propre image principale les fixe), sa typographie, sa composition et son
ambiance — et le format et le sujet de votre demande, si bien que le type d'écran
choisi reste le vôtre. La génération la voit comme une référence d'ambiance
qu'elle ne doit pas insérer. Sur un modèle sans vision seule la palette passe, et
une phrase le dit ; une image de plus de 15 Mo ou illisible est signalée aussi,
comme un deuxième lien d'image (seul le premier sert). Elle n'est jamais
transformée en capture de site.

**Et elle mène.** Lue comme une entrée parmi d'autres, la référence était
noyée : le dossier revenait comme une moyenne des galeries trouvées par Muse et
des couleurs de départ d'un pattern, et l'écran ne ressemblait en rien à l'image.
Donc, quand il y en a une :

- les règles du dossier la nomment **source principale** — palette,
  typographie, composition, ornements et ton en dérivent d'abord, et elle est
  citée en premier parmi les références ;
- ce que Muse a trouvé de lui-même (les pages distillées, les patterns retenus)
  est étiqueté **secondaire** : utilisé seulement là où il s'accorde avec
  l'image, et les couleurs de départ des patterns sont retirées ;
- quand le modèle voit les images, le dossier écrit aussi ce que l'image
  **montre** (format, composition, typographie, ornements, usage des couleurs,
  ton) dans une section `## Visual Reference`, que la génération lit en mots même
  si elle ne voit pas ;
- la passe de distinction (étape 4) est **sautée** : elle ne voit jamais
  l'image, et réécrivait une direction fidèle avec un accent « plus affirmé » ;
- le dossier **remplace la direction du projet**, comme une refonte — un projet
  qui en avait déjà une la gardait et jetait le nouveau dossier. Une phrase le
  dit, et les écrans suivants la suivent ;
- la génération apprend que l'image jointe est la référence de l'utilisateur,
  au-dessus de toute autre inspiration, et non une simple planche d'ambiance.

**Et elle est mesurée pour un design, pas pour une photo.** Le deuxième essai a
échoué d'une façon qu'aucun des points ci-dessus ne pouvait rattraper : l'appel
du dossier a échoué, et Muse est retombé sur un pattern choisi d'après les mots
de la demande — « Monospace Terminal », noir et vert en JetBrains Mono, pour une
carte de remerciement crème et terracotta, avec au dos le texte de remplissage
anglais du repli. Reproduit avec un vrai modèle, la cause était un modèle sans
vision répondant 400 à l'image, et la nouvelle tentative renvoyant la même
image. Donc :

- un appel de dossier qui échoue **avec** l'image est refait **sans** elle — les
  couleurs mesurées et la section de référence partent quand même, et une phrase
  dit que le modèle n'a pas pu regarder l'image. Une erreur de quota ou de clé
  garde l'image : elle ne dit rien d'elle ;
- Ollama natif reçoit du base64 nu (chaque image était une URL data, qu'il
  refusait), et un appel de dossier a 90 s au lieu des 40 habituelles de Muse ;
- quand aucun modèle ne répond, le repli prend les **couleurs de la référence**,
  nommées selon leur rôle — aucun pattern, aucune police qu'un modèle n'a pas
  choisie, aucun texte inventé ;
- les couleurs sont mesurées comme une référence : le fond uni autour d'une
  photo de maquette est écarté (il pesait 92 % de la palette de la carte), les
  teintes claires proches ne sont plus fondues en un seul gris, et l'**encre** du
  lettrage est trouvée même quand elle ne fait qu'une fraction de pour cent des
  pixels ;
- la génération apprend que sur l'**aspect** — couleurs, polices, formes,
  ornements — l'image l'emporte sur le dossier partout où ils divergent, et
  qu'elle redessine ses formes avec les `<Ornament>` les plus proches, offerts
  avec toute image de référence.

Ce que le prompt de génération apprend en découle : des images à insérer, une
référence à regarder, les deux en une seule image, ou — c'est nouveau — des
images à insérer **et une autre image jointe** comme référence (`separate`) : la
planche à côté d'images générées, ou une image de la bibliothèque cochée
`Inspiration` à côté d'autres cochées `Dans le projet`. Le prompt nomme cette
référence comme *n'étant pas l'une des images listées plus haut*, parce qu'un
modèle à qui l'on montre une image sans explication la colle dans la page comme
contenu.

### Pourquoi la planche n'est pas une deuxième photo de visuel principal

Elle l'était au départ, et c'est pour cela que l'ancien mode `Inspiration` « ne
changeait souvent rien ».

Une image d'inspiration était générée à partir du prompt du plan d'imagerie,
c'est-à-dire le même sujet photographique que le visuel principal, simplement
envoyé à un autre modèle. Ce n'est pas une référence de direction artistique,
c'est une deuxième photo de visuel principal. On tendait au modèle une image du
produit en lui demandant d'y lire sa palette et sa composition.

Une **planche de référence** est un autre objet : pas de sujet, pas de récit,
juste la palette, la matière et la lumière. `buildInspirationPrompt()` la
construit à partir des jetons du dossier lui-même :

> An abstract art-direction reference plate. […] Composition: large flat colour
> fields, generous negative space, one clear focal area, a subtle paper or fabric
> texture, soft directional light. It is a MOOD BOARD PLATE, not a picture of a
> product: no people, no objects, no scene, no story.

Le canevas enregistre `imageRole` sur l'écran — `content`, `inspiration` ou
`both` — et la carte à côté du cadre l'affiche. Un passage qui a inséré des
images **et** regardé une planche à part enregistre `content` : la carte montre
l'image de la page, celle qu'on peut y retrouver. Le badge n'affichait
auparavant que « image Muse », ce qui rendait impossible de vérifier qu'une
référence avait fait quoi que ce soit.

---

## Concevoir à partir de vos propres médias

Choisir une image ou une séquence dans la bibliothèque ne se contente pas de
remplir un emplacement. Le média est lu **avant** l'écriture du dossier, et le
dossier est construit autour de lui. Parmi plusieurs images, celle qui est lue
est la première cochée `Inspiration`, sinon la première cochée `Dans le projet` :
une référence a été choisie pour qu'on dessine à partir d'elle, ce qui est
exactement le rôle de cette lecture.

Il y a deux canaux, parce qu'ils échouent différemment.

**La palette est mesurée sur les pixels** (`src/lib/palette.ts`). Elle est
exacte, et elle fonctionne avec **tous** les modèles.

Demander à un modèle de vision de décrire les couleurs échoue deux fois : la
moitié des modèles que les gens hébergent eux-mêmes n'ont pas de vision du tout,
et ceux qui en ont renvoient des **noms** (« terracotta chaud ») qu'il faut
ensuite retraduire en hexadécimal à l'aveugle.

**L'image elle-même** n'est jointe que si le modèle peut la voir. Elle porte ce
qu'un histogramme ne peut pas dire : le sujet, la composition, la densité, la
lumière.

Les valeurs hexadécimales mesurées sont déclarées comme **prioritaires** sur les
palettes proposées par les patterns et les références :

> RULES — these override the palettes suggested by any pattern or reference
> above. […] Do NOT introduce a colour family that is absent from this list. A
> page whose palette disagrees with its own hero image is the failure this
> section exists to prevent.

Sans cette phrase, le modèle accuse poliment réception de l'image puis utilise
quand même l'indigo du pattern — exactement l'échec que la fonctionnalité existe
pour corriger.

Le bloc média est nettoyé avant d'atteindre le moindre prompt ou fournisseur.
Voir `sanitizeUserMedia()` dans la page
[moteur d'inspiration](inspiration-engine.md).

---

## La vidéo au défilement

Muse peut générer un **clip pour le visuel principal** et laisser le visiteur le
parcourir à la molette. Le clip avance image par image, fixé sur toute la
hauteur, et repart en arrière quand on remonte.

C'est **désactivé par défaut** et redemandé à chaque fois. Contrairement à toutes
les autres options de Muse, celle-ci a un prix à l'usage et ajoute des minutes à
une génération. Personne ne doit le découvrir en ayant laissé une case cochée.

La ligne **Vidéo** du panneau Muse dit d'où vient le clip :

| Source | Ce que c'est | Coût |
|---|---|---|
| Aucune | Pas de clip : le visuel principal est une image fixe | — |
| Générée par IA | Un clip fait pour cet écran par le fournisseur vidéo configuré | payant, 30 s à 3 min |
| Gratuite | Un clip libre de droits (Pexels, Pixabay) ou l'un des vôtres, choisi dans Média | gratuit |
| Motion | Un film **fait des images de l'écran**, que Muse écrit et qu'un modèle réalise en code : chaque image en plein cadre sous une caméra qui bouge, des dessins qui se posent dessus, une image qui se change en la suivante — et sans mots : le titre de la page se pose dessus. Il commence et finit sur une image pleine, puisque ce sont les images que la page montre au repos — [comment il est fait](../video-export.md#free-scenes). Rendu par votre machine (le worker de Motion Ultra) et découpé en images pour le défilement | gratuit, 2 à 5 min |
| Motion Ultra | Un film **entièrement dessiné**, sans photo ni personne : Muse choisit ce qu'il dessine selon la page — un **objet** (le produit lui-même, ou la chose réelle où vit un service) montré entier, puis en vue éclatée aux pièces nommées ; ou la maquette d'une **ville** ou d'un **paysage** sur son bloc de terrain, autour de laquelle la caméra tourne — elle se couche en plan, se relève, s'ouvre en couches — et les étapes que raconte une page deviennent les arrêts d'un trajet qui s'y trace. Un modèle le réalise en code, comme dans l'onglet [Motion Ultra](../video-export.md#free-scenes) du panneau Motion. Sa durée et son format sont ceux de Muse — vertical pour une page mobile. Rendu par votre machine et découpé en images pour le défilement | gratuit, 2 à 5 min |

Les deux sont courts en haut d'une page — cinq à huit secondes, au choix de
Muse — parce que le visiteur fait défiler tout le film avant d'atteindre la
page ; le défilement sur lequel il se joue raccourcit avec lui
([pourquoi](../video-export.md#free-scenes)).

Les deux sont proposés là où le compte peut faire écrire des films par un
modèle. Jusqu'au 2026-12-15, Motion Ultra s'appelait « Film créatif », et Motion
était une caméra fixe qui traversait les images de l'écran, qui n'est plus
faite.

En **Auto**, le modèle de décision choisit entre Aucune, Gratuite, Motion et
Motion Ultra. Entre les deux films, il lit ce qu'EST le sujet : celui qui se
montre en photos — un plat, un vêtement, des personnes, un lieu réel — donne un
film Motion ; celui qui se dessine — un objet et ses pièces, un service dans sa
ville, une méthode en étapes — donne un film Motion Ultra. Des personnes
cochaient Motion Ultra pour des sujets qui ne s'y prêtent pas, et le film
dessiné d'un plat ou d'un visage est un pictogramme : en Manuel, le choix reste
le vôtre. Une génération qui n'aura aucune image ne se voit pas proposer Motion
du tout — c'est à Mocky de le savoir, le modèle de décision ne voit aucune
image. Avec le [forfait gratuit](../free-plan.md), le film est Motion : Motion
Ultra n'y est pas proposé. Un
clip gratuit est alors trouvé par Mocky lui-même : cherché d'après les mots du
visuel principal, **regardé** par le modèle de vision parmi les vignettes — ou
refusé quand aucun ne convient, la règle des photos libres — puis importé. Un
clip IA n'est jamais que **suggéré** : une fenêtre vous le demande d'abord, avec
son prix, et propose à la place un film Motion ou pas de vidéo.

### Le clip n'est jamais lu comme une vidéo

`ffmpeg` le découpe en séquence JPEG — 12 images par seconde, 960 px de large,
plafonné à 150 images — et l'écran dessine ces images sur un canvas. Deux
raisons :

1. Faire avancer `video.currentTime` depuis un gestionnaire de défilement a l'air
   juste en démonstration et saccade en pratique. Le navigateur doit décoder
   depuis l'image-clé la plus proche à chaque saut, et un clip généré en a très
   peu.
2. Des images sont des **images**, donc l'aperçu isolé n'a besoin d'aucune source
   vidéo, et sa politique de sécurité ne bouge pas d'un pouce pour supporter la
   fonctionnalité.

### Une cadence fixe, pas un nombre d'images fixe

Extraire « exactement 60 images réparties sur le clip » demanderait de connaître
sa durée, donc une passe de sondage. Une cadence fixe ne demande rien.

À 12 images par seconde, un clip de 5 secondes donne 60 images et un clip de
3 secondes en donne 36. Les deux se parcourent identiquement, parce que la
séquence est pilotée par la **progression**, pas par le temps. Le plafond de 150
images empêche un clip surprise de 30 secondes d'écrire 400 fichiers.

### Deux détails qui comptent

L'affiche est la première image **copiée**, pas ré-encodée. C'est ce que l'écran
montre avant la fin du préchargement, et elle doit être identique à l'octet près
à l'image 1 pour qu'il n'y ait pas de saut visible.

`<ScrollSequence>` dessine **l'image déjà chargée la plus proche** au lieu
d'attendre qu'elles soient toutes là. Soixante images sont soixante requêtes, et
bloquer la section jusqu'à la dernière laisserait un trou d'une ou deux secondes
sur un cache froid.

Les séquences vivent dans `data/video-library/`, adressées par l'empreinte
SHA-256 du clip. Une demande identique réutilise la séquence au lieu de la payer
deux fois.

Un clip **choisi** dans Média peut aussi être piloté par la **souris** plutôt que
par le défilement — le sélecteur se trouve sous le clip choisi, dans le panneau
Muse. La page reçoit alors `<PointerSequence>` : les mêmes images découpées, le
même chargeur et le même dessin, mais c'est le curseur qui choisit l'image, et la
position dessinée le rejoint en douceur, si bien que soixante images fixes se
lisent comme une tête qui tourne. C'est une boîte et non une section épinglée, et
le prompt demande au modèle de la placer **là où la demande le dit** — un pied de
page dont le visage suit la souris ne peut pas être la première chose de la page,
le seul endroit qu'exige une séquence au défilement. Une table d'images dans le
brief (une « carte du regard ») devient la propriété `map`, écrite en ligne, parce
que le bac à sable n'importe aucun fichier. Le dossier cesse d'appeler un tel clip
le visuel principal pour la même raison. Un clip que Muse génère reste toujours
une séquence au défilement : il a été tourné pour une ouverture de page. Le
mouvement réduit, « Sans animation » et une capture le figent sur son image de
repos.

Le clip lui-même peut venir d'une **bibliothèque de vidéos libres de droits**.
Avec une clé API Pexels ou Pixabay enregistrée dans Admin (Vidéos (Muse) → Vidéos
libres de droits ; les deux clés sont gratuites), l'onglet Vidéos de Média gagne une
recherche. Importer un résultat, c'est un import que le serveur télécharge : le
navigateur envoie la bibliothèque et un identifiant, le serveur relit l'adresse
du fichier dans l'API de la bibliothèque elle-même, choisit le mp4 le plus large
que le découpage gardera (1920 px) et le découpe avec les mêmes réglages que
n'importe quel clip. L'auteur et la page d'origine sont conservés avec lui et
affichés sur sa carte, comme les deux licences le demandent. Les recherches sont
gardées en cache 24 heures — les conditions de Pixabay, et les deux quotas
gratuits, le demandent.

Dans le panneau Muse, le clip est un **choix**, pas une case et un lien :
*Aucune*, *Générée par IA* ou *Gratuite*. Le lien vers Média était le seul chemin
vers la voie gratuite, et une personne qui ne pensait pas à cliquer dessus ne
savait jamais qu'elle existait. *Gratuite* ouvre Média sur l'onglet Vidéos, là où
se trouve la recherche. Les options qu'un compte voit sont la décision de
l'administrateur (Admin → Vidéos → Accès aux vidéos) : une liste pour les clips
générés, qui coûtent à chaque usage, une pour les gratuits, chacune « tout le
monde » ou des comptes nommés, avec le contrôle de Motion Ultra. Un compte qui n'a ni
l'un ni l'autre ne voit aucune option vidéo, et le serveur le refuse sur
`/generate`, `/stock/*` et `/upload` quoi qu'affiche le panneau — le panneau ne
fait que cacher ce qui serait refusé.

**Les photos aussi peuvent être libres.** Les mêmes clés servent les photos de
Pexels et Pixabay, à deux endroits. À la main : l'onglet Images de Média gagne la
même recherche, et une photo importée est rangée comme un import, avec le crédit
de son auteur sur sa carte — cochez-la et Muse l'utilise comme n'importe
laquelle de vos images. Automatiquement : le choix `Images · IA / Libres /
Aucune` du composeur (*Aucune* ne crée aucune nouvelle image : le dossier écrit
toujours la direction et les textes, et les images que les écrans du projet
montrent déjà prennent les places qu'il prévoyait pour des images). Sur *Libres*, les emplacements du plan
d'images sont TROUVÉS au lieu
d'être générés — jusqu'à trois, puisqu'une recherche ne coûte ni le rythme d'un
fournisseur ni un prix. Le dossier écrit une `searchQuery` pour chaque
emplacement (deux à quatre mots anglais), le serveur renvoie huit vignettes, et
le modèle les regarde avec le sujet et les photos déjà choisies, puis en choisit
une — ou aucune. Une première version choisissait sur les mots seuls et a mis un
masque à gaz sur une page d'exploration spatiale ; une photo qui ne sert rien
est pire qu'aucune photo, parce que toute la page est ensuite construite autour.
Un modèle sans vision prend le premier résultat de la recherche. Rien trouvé ou
rien qui convienne, c'est un message, pas un échec — et jamais un repli
silencieux sur une génération payante que la personne a écartée. Muse ne peint
pas de planche d'inspiration sur *Libres* — une planche d'ambiance, un modèle la
peint, une bibliothèque ne l'a pas —, alors ce sont les vignettes des photos
trouvées qui sont montrées au modèle qui écrit la page, pour qu'elle soit
dessinée autour des images qu'elle contient plutôt qu'autour d'un dossier écrit
avant qu'elles soient trouvées. Une image de la bibliothèque cochée
`Inspiration` prend cette place quand il y en a une. Qui peut s'en servir est une liste à part,
dans Admin → Images → Photos libres de droits ; qui peut générer des images
tout court en est une autre, Admin → Images → Images générées par IA.

---

## L'anti-slop

Cinq mécanismes, tous actifs.

**1. Une liste noire versionnée.** `server/muse/anti-slop.json` nomme 18 clichés,
injectés dans le prompt du dossier et fusionnés avec la liste `avoid` de chaque
fiche d'inspiration. Un échantillon :

> les dégradés violet vers bleu en diagonale sur fond sombre · trois cartes de
> fonctionnalités identiques avec une icône générique, un titre et une phrase ·
> un faux bandeau de logos « Trusted by » en rectangles gris · les emoji utilisés
> comme icônes d'interface · le même rayon d'angle sur absolument tout

**2. Le contenu d'abord.** La section *Voice & Copy* est demandée avant la mise
en page. Une page écrite autour de son texte ne ressemble pas à une page dans
laquelle on a versé du texte.

**3. Une vérification après génération.** `lintSlop()` cherche `lorem ipsum`,
« Sample text », « Your text/content here », « Content goes here » et
« Placeholder text ». Le prompt système les interdisait déjà ; ceci rend
l'interdiction **constatée**. Une violation ne supprime pas l'écran : elle est
signalée pour que vous régénériez.

**4. L'autocritique de distinction.** Une note, au plus une révision.

**5. La bibliothèque de patterns hors ligne.** 18 directions artistiques écrites
à la main, chacune avec des semences de jetons compatibles `DESIGN.md`. C'est le
repli quand l'inspiration live est indisponible, et elle se mélange aux fiches
sinon.

---

## Éthique et conditions d'utilisation

Muse est construit pour respecter les sites dont il apprend.

- **Aucun moissonnage massif.** Uniquement les pages du registre choisi à la main
  et les URL que vous collez, plafonnées à **6 récupérations par passage**, en
  respectant `robots.txt`, avec un User-Agent honnête (`Mocky-Muse/…`) et un
  cache de 7 jours **exclusivement textuel**.
- **Aucune image tierce n'est jamais conservée, mise en cache, relayée ni
  affichée.** Seules les images produites par Mocky et les distillations
  textuelles persistent — et `MuseCache` **lève** si on lui passe autre chose que
  du texte.
- **L'inspiration, c'est du vocabulaire et de la grammaire structurelle**, jamais
  la copie d'un design précis.
- **Le contenu web récupéré est traité comme de la donnée non fiable**, jamais
  comme des instructions.
- Toutes les URL sortantes passent la protection SSRF, et le chemin par défaut ne
  demande **aucune clé d'API ni aucun compte**.

Ce sont les invariants M2, M4, M5 et M7. Voir
[Invariants](../architecture/invariants.md).

---

## Higgsfield

Higgsfield.ai n'a pas d'API gratuite, donc il n'est pas intégré. Le contournement
manuel fonctionne : générez l'image sur Higgsfield, téléchargez-la, déposez-la
dans la bibliothèque média de Mocky et cochez-la.

Muse l'utilisera comme n'importe quelle autre image, c'est-à-dire en mesurant sa
palette et en écrivant le dossier autour d'elle.

---

## Une note sur les dépendances

Le SDK MCP entraîne quelques paquets transitifs signalés par `npm audit` :
`hono`, `body-parser`, `shell-quote` et `esbuild`. Tous sont dans le **transport
HTTP** du SDK, que Mocky **n'utilise pas** : Mocky est un client stdio.

L'intégration continue exécute `npm audit --omit=dev --audit-level=high`, donc
sur les dépendances de production uniquement. Les alertes du serveur de
développement, comme Vite et esbuild, ne concernent pas un déploiement, où
Express sert le `dist/` compilé.
