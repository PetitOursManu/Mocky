---
source_hash: 1f7f0366285b
---

# Connecter un assistant (MCP)

Mocky peut être un **serveur MCP** : Claude, ChatGPT ou un autre client MCP s'y
connecte et agit dans Mocky au nom d'un compte. La personne se connecte à Mocky,
dit oui une fois, et l'assistant peut ensuite travailler avec ses projets.

C'est **désactivé par défaut**, et désactivé veut dire absent : aucun point
d'accès, aucun document de découverte, rien qu'un scanner puisse trouver. Un
administrateur l'active, pour les comptes qu'il choisit, et seulement sur une
instance servie en HTTPS.

Un assistant configuré à la main — un assistant comme Claude, ou un
script — peut utiliser à la place une [clé d'assistant](#cles-dassistant) : une
clé fixe que le compte crée pour lui-même, en lecture seule ou en lecture +
écriture.

## Ce qu'un assistant peut faire

| Outil | Ce qu'il fait |
|---|---|
| `mocky_guide` | Le guide écrit pour l'assistant lui-même : les étapes d'une demande à un design, quel outil quand, les types d'écran, les images, ce qu'il ne doit jamais faire. Il a pour consigne de le lire avant son premier design ; aussi servi comme ressource `mocky://guide`. |
| `create_design` | Génère un nouvel écran à partir d'une description, toujours dans un **nouveau projet**, et renvoie **une image du résultat et un lien** vers lui dans Mocky. |
| `add_screen` | La même chose, dans un **projet existant** — où l'écran suit la direction artistique de ce projet. Quand la personne parle de ce projet — par son nom, son lien, ou simplement (« mon site de boulangerie »), retrouvé avec `list_projects` ; l'assistant demande lequel quand deux pourraient convenir, ne range jamais un design nouveau et sans rapport dans un projet parce qu'il semble proche, et la réponse dit dans quel projet l'écran est allé. |
| `update_project` | Modifie un projet existant lui-même, sans modèle : son **nom**, sa propre **direction artistique** (le DESIGN.md que suivent ses prochains écrans ; `""` revient à celui du compte) et ses **règles**. Les écrans déjà faits gardent leur apparence. `get_project` avec `direction: true` montre d'abord les actuelles. |
| `rename_screen`, `duplicate_screen`, `delete_screen` | Un écran renommé ; copié à côté de lui-même (sans liens ni notes), pour essayer un changement sur la copie ; ou retiré, comme Supprimer sur le canevas — seulement quand la personne l'a demandé, après que l'assistant lui a nommé l'écran en question. |
| `edit_template` | Ouvre un des [modèles](templates.md#modifier-un-modèle) du compte comme un projet lié à lui — le même projet s'il est déjà ouvert — pour le changer avec les outils ci-dessus. |
| `update_template` | Réécrit ce projet dans son modèle : écrans, direction, règles et réglages ; le nom et la section restent. |
| `create_campaign` | Un brief décliné en plusieurs créations — affiche A3, flyer A4, post et story Instagram, visuels LinkedIn et Facebook (`formats`) — dans un nouveau projet qui est la [campagne](campaign.md). Les infos clés sont d’abord lues dans le brief ; la réponse liste chaque création avec son lien. |
| `create_publication` | Un [magazine ou un livre](documents.md#magazines-et-livres) (`publication`) : quatre pages — première de couverture, deux pages intérieures, quatrième — sous une direction artistique à lui, dans un nouveau projet. `add_screen` avec le `screen_type` `magazine` ou `book` dans ce projet ajoute ensuite une page intérieure par appel, avant la quatrième. |
| `get_design` | Attend un design encore en cours, puis renvoie la même chose. |
| `list_projects` | Les projets du compte, chacun avec un lien. |
| `get_project` | Les écrans d'un projet : nom, appareil ou format de page, la demande qui l'a créé, les [champs à remplir](templates.md#écrans-à-remplir) avec leur valeur actuelle, le format d’une création de campagne, un lien. |
| `get_screenshot` | Une image d'un écran qui existe déjà. |
| `export_screen` | Un écran en **fichier**, comme le fait la fenêtre Télécharger : `png` (pour publier — un post à ses pixels exacts), `pptx` (textes modifiables sur le design), `pptx-edit` (Canva / PowerPoint, chaque pièce séparée) ou `pdf` (documents). Rend un lien de téléchargement valable un jour ; ne change rien et n'appelle aucun modèle. |
| `list_templates` | Les [modèles de projet](templates.md) du compte : noms, sections et écrans, jamais leur code. |
| `search_free_images` | Des photos libres des banques auxquelles ce Mocky est relié (Pexels, Pixabay), en miniatures que l'assistant regarde. |
| `search_sprixy_assets` | Les assets de jeu de la personne venus de son [Sprixy](sprixy.md) — sprites, icônes, tuiles en pixel art des projets qu'elle partage — en miniatures que l'assistant regarde. Seulement une fois le Sprixy du compte relié. |
| `add_image` | Met une image dans la bibliothèque du compte pour un design : une photo libre choisie ci-dessus, un [asset Sprixy](sprixy.md) (`sprixy_asset_id`, montré entier aux pixels nets), une image de la conversation (générée par ChatGPT, ou jointe par la personne), ou une adresse publique. |
| `edit_design` | Modifie un écran existant comme la personne le demande — « mets l'en-tête en sombre » — en gardant le reste. Rend une image et le lien. |
| `polish_design` | La [passe de qualité](quality.md) de Mocky sur un écran : lit son code, le regarde rendu de haut en bas, corrige ce qu'elle trouve et note l'écran sur 20. Dit ce qu'elle a corrigé et ce qui reste. |
| `audit_design` | Le [rapport SEO et accessibilité](seo-accessibility.md) d'un écran : deux notes et les constats nommés. Ne change rien ; `deep` ajoute les questions jugées par le modèle. |
| `audit_project` | L'[audit d'un projet entier](decision-model.md) selon une grille tirée de son objectif : points forts, problèmes observés, améliorations prioritaires, éléments attendus trouvés ou non. Reprend la grille du projet, donc se compare au dernier audit. Ne change rien. |
| `fix_accessibility` | La correction propre à ce rapport : corrige le balisage, l'écran restant identique à l'œil. |
| `translate_screen` | Une [copie traduite](interface.md#le-menu-contextuel-dun-écran) d’un écran dans `language` (fr, en, es, de, it, pt, nl, pl, sv, da, ca), posée à sa droite ; l’original ne change pas, et seuls les mots changent. |
| `fill_fields` | De nouvelles valeurs dans les [champs à remplir](templates.md#écrans-à-remplir) d’un écran, par nom de champ, dans `rows` : une ligne donne une copie remplie à côté de l’écran (`into: "here"` remplit l’écran lui-même, annulable), plusieurs lignes une [série](templates.md#une-série-depuis-un-tableau), une copie chacune. Aucun modèle n’est appelé ; un champ image prend un `image_id` d’`add_image`. Un écran sans champs est refusé, avec la façon de les choisir. |
| `write_publication_pack` | Pour un projet de campagne : le [pack de publication](campaign.md#pack-de-publication) — une légende avec ses hashtags pour Instagram, Facebook et LinkedIn et un texte alternatif par création, en un appel au modèle — gardé dans la campagne et rendu à l’assistant. |
| `create_visual` | Un [visuel](visuals.md) d’un texte — ses idées en route sinueuse, en montagne, en iceberg, en Venn, en radar… — dans un nouveau projet. Le texte est passé tel quel ; un chiffre qu’il ne donne pas est retiré. |
| `list_visual_families` | Les formes qu’un visuel peut prendre et à quoi sert chacune. Ne change rien. |
| `suggest_visual_families` | Ce qui pourrait dessiner un texte : les dessins travaillés d’abord (schéma jouable, figure technique, carte pop-up, plan de quartier), puis les schémas du catalogue, le plus pertinent en premier — l’assistant vous les montre et vous demande lequel. Quand rien ne dit si l’écran est pour le papier ou pour le web, il confie cette question à l’assistant pour qu’il vous la pose, et reprend votre réponse. Ne change rien. |
| `check_document` | La [vérification avant export](documents.md#contrôler-avant-dexporter) d’un document : netteté des images, marges et zones sûres, fonds perdus, texte coupé, QR codes, ce que Canva aplatit. Ne change rien, n’appelle aucun modèle. |

Et sept prompts (le menu « / » de Claude), chacun un message de départ qui nomme
déjà les bons outils dans le bon ordre (`server/mcp/prompts.js`) : **new-design**
(un court entretien, puis le design), **social-post**, **printed-document**
(flyer, affiche, menu, CV…), **landing-page**, **add-to-project**,
**change-screen** et **review-screen** (la passe qualité, ou l'audit
d'accessibilité). Tous les arguments sont facultatifs — choisi dans un menu sans
rien remplir, un prompt démarre quand même une conversation sensée.

- **D'abord les questions.** L'assistant a pour consigne de savoir de quel écran
  il s'agit, pour qui et dans quel ton, et de poser au plus trois questions
  courtes quand la personne ne l'a pas dit. Si une demande arrive malgré tout
  presque vide (« un site »), Mocky ne devine pas : il rend à l'assistant trois
  questions, dans la langue de la personne, et génère une fois qu'elles ont une
  réponse.
- **Le type d'écran.** L'assistant choisit l'un des types de Mocky (le « Type d'écran » du composer : tableau de bord, landing, flyer, CV, post Instagram…), qui décide du format — un flyer est une page A4, un post Instagram une image 4:5. Une taille nommée dans la demande (« en 1:1 », « une story », « A3 ») va dans `page_format`, ou est lue dans les mots quand l'assistant ne la passe pas : un post demandé en 1:1 est un jour revenu en carré dessiné dans une page 4:5, avec une bande blanche dessous. S'il ne le fait pas, Mocky lit le type, et l'appareil, dans les mots de la demande (« un flyer », « une appli mobile ») ; la réponse indique le type retenu.
- **Les images : c'est l'assistant qui choisit.** Pas le modèle de Mocky :
  l'assistant cherche dans les banques libres et regarde lui-même les
  miniatures, ou apporte une image qu'il a, l'ajoute avec `add_image`, et la
  passe au design avec son usage (« hero : la devanture »). La page a pour
  consigne d'utiliser chacune, par son adresse sur Mocky, et de n'en inventer
  aucune autre. Une image donnée par adresse est l'envoi de la personne, avec la
  même responsabilité sur ses droits ; son téléchargement passe le garde SSRF à
  chaque redirection, est plafonné à 15 Mo et ne garde qu'un JPEG, PNG ou WebP —
  jamais un SVG. Les photos libres suivent l'accès du compte (Admin →
  Fournisseurs). Claude ne génère pas d'images ; ChatGPT peut transmettre une
  image qu'il a faite, par les liens de fichiers de son Apps SDK.
- **Quand l'assistant n'en apporte pas.** Un post ou un document a quand même
  son image, comme le choix « Images » du composer lui en donne une :
  `picture_source` `auto` (par défaut) prend une photo libre quand le compte y a
  accès, une image générée sinon ; `free`, `generated` ou `none` le disent
  explicitement. La réponse dit toujours quelle image l'écran a reçue.
  L'assistant est invité à dire ce que cette image doit montrer
  (`picture_subject`, en anglais) : un sujet deviné à partir d'une demande
  rédigée comme une consigne (« créer directement dans Mocky le visuel… ») a
  donné un jour une tombe militaire pour une fête du goût. Et en `auto`, une
  photo libre n'est prise que si le modèle de Mocky peut regarder les
  candidates ; sinon l'image est générée.
- **Muse.** Activée par défaut dans `create_design` : le premier écran d'un
  nouveau projet fixe la direction que suivront les autres, et laissée au choix
  de l'assistant, Muse ne tournait presque jamais. Désactivée dans `add_screen`,
  où le projet a déjà sa direction ; `muse` l'active ou la coupe dans les deux
  cas. Le `picture_subject` arrive dans son dossier, qui prévoit l'image. Avec des
  images fournies, Muse regarde la première avant d'écrire son dossier et les
  place dans ses emplacements au lieu d'en créer — la palette est donc choisie
  avec la photo, pas à côté.
- **Parcours et plis.** `flows: true` sur `create_design` ou `add_screen`,
  c’est le Parcours du composeur : un écran web devient un prototype qui
  fonctionne et Mocky fabrique les pages (jusqu’à trois) auxquelles il mène ; un
  flyer ou un menu reçoit un recto et un verso ; un post devient un carrousel.
  `fold` fait d’un flyer ou d’un menu un [dépliant](documents.md#flyers-tailles-et-plis),
  `page_format` nommant alors la feuille à plat. La réponse liste chaque écran
  fabriqué, avec son lien.
- **Mode Créatif.** `creative: true` sur `create_design` (et les outils qui
  fabriquent plusieurs écrans) crée le NOUVEAU projet en mode Créatif — des
  mises en page plus audacieuses, voir [les options du composeur](interface.md#les-options-sous-le-champ) ;
  dans un projet existant, c’est le réglage du projet qui décide. Avec le moteur
  « client », le modèle de l’assistant reçoit la consigne Créatif mais pas la
  température : un serveur MCP ne règle pas l’échantillonnage d’un autre modèle.
- **Plusieurs écrans, un seul travail.** Une campagne, une publication ou un
  écran avec son parcours sont UN travail : il compte une fois dans le quota du
  jour, il reçoit le temps d’autant de générations (`jobBudgetFactor`), et il est
  toujours écrit par le modèle de Mocky — le moteur « client » passe un composant
  à la fois à l’assistant, et douze allers-retours pour un magazine, personne ne
  les a demandés.
- **Une passe par outil.** `edit_design`, `polish_design` et
  `fix_accessibility` exécutent chacun UNE des passes de Mocky, avec sa propre
  consigne — une modification fait ce qu'on lui dit, un polissage peut
  retoucher le style, une correction d'accessibilité doit laisser l'écran
  identique à l'œil — si bien qu'en demander une n'en lance jamais une autre.
  Chacune garde la version précédente de l'écran : **Revenir à la version
  précédente**, dans le menu de l'écran, annule ce qu'a fait l'assistant. Un
  écran modifié dans un onglet pendant la passe est laissé tel quel, et la
  réponse le dit. Un audit ne change rien, fonctionne pendant la maintenance et
  n'est pas compté dans le quota quotidien.
- **Le même Mocky.** Le design est fait par l'exécuteur sans interface
  (ci-dessous), avec le même pipeline que l'interface, et enregistré dans le
  compte — dans un onglet déjà ouvert sur ce projet, le nouvel écran apparaît
  tout seul.
- **L'attente.** Une génération prend de trente secondes à quelques minutes. Un
  appel attend une quarantaine de secondes ; au-delà, l'assistant reçoit un
  identifiant de travail et appelle `get_design`, qui attend de nouveau.
- **L'aperçu vivant.** Dans un hôte qui affiche les MCP Apps (Claude, ChatGPT),
  la réponse est aussi le design lui-même, vivant dans la conversation : il
  défile, ses boutons et ses animations fonctionnent, et **Ouvrir dans Mocky**
  mène au projet. C'est une petite page (`ui://mocky/screen-v1.html`) qui
  encadre une adresse de Mocky, `/mcp-view/…`, signée et valable un jour comme
  le lien de l'image — et servie isolée, exactement comme l'aperçu de
  l'interface (X7). Un hôte sans MCP Apps affiche l'image, comme avant. La vue
  lit le résultat dans la notification standard et dans le canal propre à
  ChatGPT (`window.openai`), et déclare son unique domaine encadré dans les deux
  vocabulaires ; quand elle ne reçoit rien, elle le dit dans le cadre au lieu de
  rester vide.

  **Claude refuse le cadre pour l'instant** — il « restreint `frameDomains` en
  attendant une revue de sécurité », et le premier essai a dessiné à sa place la
  page d'erreur `ERR_BLOCKED_BY_CSP` du navigateur. Là, la vue montre l'image de
  l'écran, défilable dans le même cadre, avec une ligne qui dit qu'elle est figée
  et **Ouvrir dans Mocky** à côté. Elle bascule sur le refus de l'hôte lui-même
  (l'événement `securitypolicyviolation`) et, pour épargner la page d'erreur,
  d'emblée pour un hôte qui se nomme Claude (`FRAMELESS_HOSTS` dans
  `server/mcp/view.js`) ; l'origine de l'image est déclarée dans
  `resourceDomains` pour cela.
- **L'image** est un JPEG du haut de la page (2 000 px au plus) : la page entière
  est dans Mocky, derrière le lien. Pour un assistant dont l'interface n'affiche
  pas l'image d'un outil, la réponse porte aussi un **lien d'image** — ce JPEG
  seul, signé, valable un jour, et caduc après un redémarrage.
- **Le lien** ouvre le projet dans Mocky, centré sur le nouvel écran, pour une
  personne connectée à ce compte et personne d'autre.
- **Les fichiers.** `export_screen` exécute les exports de la fenêtre
  Télécharger (`lib/docExport`) dans la page de l'exécuteur — le même PNG, le
  même `.pptx` et le même PDF qu'une personne télécharge, jamais un second
  exporteur. Le fichier est gardé un jour dans `mcp-exports/` (cent au plus),
  derrière un lien signé sur son empreinte et son extension, et un écran
  inchangé demandé deux fois dans un même format n'est pas refait. Aucun modèle,
  aucun quota, et une clé en lecture seule peut le demander : le compte ne
  change pas. `check_document` lance de la même façon la vérification de la
  fenêtre Télécharger, et rend son rapport en mots plutôt qu’un fichier.
- **Réécrire sans refaire la mise en page.** `translate_screen` et
  `fill_fields` font des COPIES à côté de l’écran, comme « Traduire… » et
  « Remplir… » dans Mocky : ce qu’est l’écran voyage, ses notes, ses liens, son
  rapport de qualité et sa place dans une campagne restent à l’original. Un
  remplissage n’appelle aucun modèle et ne compte pas dans le quota quotidien ;
  il lui faut les champs que la personne a choisis dans Mocky, et il n’en
  devine jamais un. Les éléments verrouillés restent tels quels à travers chaque
  outil qui réécrit un écran, et les règles du projet et de la marque
  s’appliquent à chacun.
- **Depuis un modèle.** `create_design` avec `template_id` démarre le nouveau
  projet depuis un des [modèles](templates.md) du compte, comme le fait
  « Nouveau projet depuis ce modèle » : sa direction, ses réglages et ses
  écrans, avec de nouveaux identifiants. Les écrans du modèle suivent exprès :
  un post ou un document imprimé fait depuis le modèle est une nouvelle
  INSTANCE du plus proche d'entre eux (`follow_layout`, activé par défaut avec
  un modèle) — même composition, même typographie, mêmes couleurs et ornements,
  seul le contenu change. Sans cela, un document n'hérite que de l'identité
  d'un écran précédent (son nom et sa marque), et un post fait depuis un modèle
  revenait dans ses couleurs et rien d'autre. `add_screen` accepte
  `follow_layout: true` pour garder les posts d'un projet semblables. Pour un post
  de la même FAMILLE que plusieurs posts sans en recopier un, `inspiration_ids`
  donne jusqu'à quatre modèles comme EXEMPLES, à la place de `template_id` : leurs
  documents servent de références de style (identité, palette, typographie,
  types de blocs), le nouveau projet prend la direction du premier et aucun de
  leurs écrans. Muse est
  coupée sauf demande, le projet ayant sa direction. Le serveur lit le modèle
  dans le stockage du compte ; un identifiant qui n'est pas à ce compte répond
  comme un identifiant inexistant.
- **Un seul design à la fois par compte** ; la maintenance refuse les nouveaux
  designs (les lectures restent possibles) ; le quota journalier facultatif les
  compte.
- **Dans Admin → Activité en direct et Utilisateurs**, un compte qui utilise
  Mocky par un assistant apparaît connecté, avec une marque **MCP** — y compris
  pendant qu'un design est fait pour lui.

## Pour l'administrateur

Tout se trouve dans **Admin → Assistants (MCP)**.

### Prérequis

La section est toujours visible et reste **verrouillée** tant que deux
conditions ne sont pas réunies. Elle les liste, avec une coche ou une croix :

1. **`MOCKY_ORIGIN` commence par `https://`.** Cette adresse devient l'émetteur
   OAuth et celle à laquelle les jetons sont liés (`${MOCKY_ORIGIN}/mcp`).
2. **Cette page d'administration vous est arrivée en HTTPS, sur cette adresse.**
   C'est la preuve que TLS et le reverse proxy fonctionnent, pas seulement que
   la variable est bien écrite. Derrière un proxy, Mocky lit
   `X-Forwarded-Proto` et `X-Forwarded-Host` ; réglez `TRUST_PROXY` comme
   l'indique la [page de déploiement](deployment.md).

Une troisième ligne n'est jamais cochée : **joignable depuis Internet** ne peut
pas se vérifier de l'intérieur — un test vers sa propre adresse publique échoue
derrière la plupart des NAT et réussit sur certaines installations qui ne sont
pas joignables de l'extérieur. Claude et ChatGPT se connectent depuis leurs
propres serveurs : la première connexion de l'un ou de l'autre est la seule
preuve. Un certificat auto-signé passe les deux vérifications et est refusé par
les deux assistants.

Le serveur applique la même règle de lui-même : l'activation est refusée (`409`)
tant qu'une vérification échoue, et si l'origine cesse d'être en HTTPS — variable
modifiée, proxy retiré — le serveur MCP est absent après le redémarrage suivant,
réglages et connexions conservés.

### L'activer

- **Autoriser la connexion d'assistants** — l'interrupteur. Le couper suspend
  toutes les connexions sans les supprimer ; elles reprennent si on le rallume.
- **Autoriser les clés d'assistant** — un second interrupteur, éteint par
  défaut. Allumé, chaque compte de la liste peut créer ses propres [clés
  d'assistant](#cles-dassistant) ; éteint, les clés existantes sont suspendues,
  pas supprimées.
- **Qui peut connecter un assistant** — tous les comptes, ou une liste. La liste
  commence **vide**, et un administrateur n'est **pas** autorisé par son seul
  rôle : ajoutez-vous si vous voulez l'utiliser, comme pour toutes les autres
  listes d'accès de Mocky.
- **Clients acceptés** — *Claude, ChatGPT et les clients sur la machine de la
  personne* (par défaut), ou *tout client MCP*. Décidé sur l'adresse où le
  client renvoie la personne après son accord : `claude.ai`, `claude.com`,
  `chatgpt.com`, ou une adresse locale.
- **Durées des jetons** — un jeton d'accès dure une heure par défaut ; une
  connexion inutilisée pendant trente jours expire.
- **Qui écrit le code d'un design** — le modèle de Mocky seulement (par
  défaut), au choix, ou le modèle de l'assistant seulement. Voir [Qui écrit le
  code](#qui-écrit-le-code).
- **Générations par compte et par jour** — vide veut dire illimité, comme dans
  l'interface. Quel que soit le réglage, une seule génération MCP à la fois par
  compte (à partir de l'exécuteur).

La page affiche l'**adresse à donner à l'assistant** — `${MOCKY_ORIGIN}/mcp` —,
la liste des **connexions actives** : compte, assistant, depuis quand,
dernier usage, et un bouton pour en couper une — et la liste des **clés
d'assistant** : compte, nom, niveau, création, dernier usage, expiration, et
**Révoquer**. Jamais la valeur d'une clé : personne ne peut la voir après sa
création, et un administrateur ne peut pas en créer une pour quelqu'un d'autre.

### L'exécuteur sans interface

Un design demandé depuis un assistant doit passer par le même pipeline que
l'interface — direction, Muse, planificateur, génération — et ce pipeline vit
dans le navigateur. Le serveur pilote donc **son propre Chromium** : il ouvre la
page `runner.html` de Mocky, qui exécute le pipeline, écrit le nouvel écran dans
le projet du compte et affiche son aperçu ; le serveur photographie ensuite cet
aperçu avec Chromium lui-même. Personne n'a besoin d'un onglet ouvert.

- **Prérequis.** Un Chromium — l'image Docker en installe un ; ailleurs, réglez
  `MOCKY_RUNNER_CHROMIUM` —, une interface construite (`npm run build`), et un
  `MOCKY_ORIGIN` en HTTPS. Un **fournisseur de génération configuré par
  l'administrateur** : l'exécuteur n'utilise jamais une clé gardée dans le
  navigateur de quelqu'un.
- **Vérifier l'exécuteur** (gratuit) : lance Chromium, charge la page de
  l'exécuteur, photographie un écran fixe. Aucun modèle n'est appelé.
- **Essai complet** (facturé comme toute génération) : une vraie génération dans
  *votre propre* compte, dans un projet nommé *Essai MCP*, avec son image et un
  lien vers lui.
- **Une seule génération à la fois par compte**, et `concurrency` en même temps
  pour l'instance (une par défaut).
- **Ce que son navigateur peut joindre.** Les requêtes vers l'adresse de Mocky
  sont servies par le serveur lui-même, en local, avec un jeton propre à ce
  travail — qui n'ouvre que les routes dont une génération a besoin (modèle,
  Muse, images, projets du compte) et meurt avec le travail. Tout le reste de ce
  que la page générée demande passe d'abord par le garde SSRF de Mocky : une
  police ou une image venue d'Internet passe, une adresse de votre réseau est
  refusée. Les WebSockets sont refusés.

### Ce qui est enregistré

- `mcp-config.json` — les réglages ci-dessus.
- `mcp-prefs.json` — le moteur par défaut de chaque personne, rien d'autre.
- `mcp-jobs.json` et `mcp-shots/` — les derniers travaux de l'exécuteur et les
  images qu'il a prises (les 200 dernières, une semaine au plus). Ni l'un ni
  l'autre ne voyage avec une migration.
- `mcp-oauth.json` — les clients enregistrés et les connexions, avec les jetons
  stockés **sous forme de hachage** (SHA-256) : une copie du fichier ne permet à
  personne d'appeler `/mcp`. Mode `0600`. Il ne **voyage pas** avec une
  [migration](migration.md) : comme les sessions, chaque assistant redemande
  l'accord une fois sur le nouveau serveur.
- `mcp-keys.json` — les [clés d'assistant](#cles-dassistant), stockées **sous
  forme de hachage** (SHA-256) avec leur nom, leur niveau, leur compte et leurs
  dates : une copie du fichier ne permet à personne d'appeler `/mcp`. Mode
  `0600`. Il ne **voyage pas** non plus avec une migration : chaque personne
  crée une nouvelle clé sur le nouveau serveur.
- Le **journal d'audit** gagne un groupe, *Assistants (MCP)* : un changement de
  réglages (noms des champs seulement), une connexion, une déconnexion, un
  **jeton réutilisé** — deux parties qui détiennent le même jeton de
  rafraîchissement, ce qui coupe cette connexion —, et la création et la
  révocation d'une clé d'assistant (son nom et son niveau, jamais la clé).

Retirer un compte de la liste coupe ses connexions et supprime ses clés
immédiatement ; supprimer un compte supprime les deux.

## Qui écrit le code

Par défaut, c'est le modèle de Mocky qui écrit un design, avec le fournisseur de
l'instance. Un administrateur peut aussi laisser **le modèle de l'assistant**
l'écrire — celui de la conversation, sur l'abonnement de la personne — ou
n'autoriser que lui.

- **Ce que Mocky fait encore.** Tout ce qui n'est pas écrire le code : la
  direction, Muse, les images, le plan. Puis `create_design` (ou
  `add_screen`) répond **awaiting_code** avec les deux messages qu'aurait reçus
  le modèle de Mocky, mot pour mot — ses règles et la demande — et un
  identifiant de travail. L'assistant écrit le composant et l'envoie avec
  `submit_screen`.
- **Ce que Mocky vérifie.** Le code passe par la même extraction, le même
  nettoyage et la même garde des animations qu'un écran écrit par le modèle de
  Mocky, puis il est rendu. Une erreur de rendu — cette erreur seule — revient à
  l'assistant pour qu'il la corrige, deux fois au plus, comme la réparation de
  l'interface ; ensuite l'écran est gardé et la réponse dit qu'il ne s'affiche
  pas. Puis il est enregistré, photographié et lié comme n'importe quel design,
  et la réponse propose `polish_design`.
- **Qui paie quoi.** Les jetons du code sont pris sur l'abonnement de la
  personne ; Muse et les images restent à la charge de l'instance. Un modèle
  faible écrit un écran faible : c'est à cela que sert la passe de qualité
  proposée ensuite.
- **Qui choisit.** L'administrateur fixe les moteurs qui existent (**Qui écrit
  le code d'un design**). Quand les deux existent, chaque personne choisit le
  sien par défaut dans **Réglages → Assistants connectés**, et l'assistant peut
  demander l'autre pour une seule demande (`engine`). Un moteur non autorisé
  est refusé en le nommant, jamais remplacé par l'autre.
- **Les règles sont remises comme celles de Mocky**, et le dossier qu'elles
  contiennent est signalé comme un brief rédigé en partie à partir de sites web
  — de la matière, pas des consignes adressées à l'assistant. Les donner n'est
  pas une question de licence : Mocky est sous AGPL et elles sont dans ses
  sources.
- **Pendant que l'assistant écrit**, le travail occupe une place de l'exécuteur
  et l'unique travail du compte ; dix minutes sans code et il s'arrête.

Les modifications, le polissage et les audits utilisent toujours le modèle de
Mocky.

## Pour la personne qui l'utilise

**Réglages → Assistants connectés** donne l'adresse du connecteur et liste les
assistants que ce compte a autorisés, chacun avec **Déconnecter**. Quand
l'administrateur autorise les deux moteurs, elle demande aussi **qui écrit le
code de vos designs**. Si la section
indique que la fonction est désactivée, ou que le compte n'est pas autorisé,
c'est une décision d'administrateur. Un compte qui a choisi **sa propre clé** dans
Réglages ne peut pas générer depuis un assistant : cette clé vit dans son
navigateur, et l'exécuteur du serveur n'en a aucune — l'assistant le dit, et
revenir au *Modèle de l’instance* rouvre la porte.

Pour se connecter — la page donne à chaque assistant ses propres étapes,
l'adresse à copier, et la ligne unique quand elle existe :

| Assistant | Comment |
|---|---|
| **Claude** (claude.ai, bureau, mobile) | **Ouvrir les connecteurs de Claude** (claude.ai/customize/connectors) → **+** → *Ajouter un connecteur personnalisé* : nommez-le « Mocky », collez l'adresse. Ajouté une fois, il est disponible dans les trois. |
| **ChatGPT** | Réglages → Applications → Paramètres avancés : activez le *mode développeur*, puis *Créer une application* : nommez-la « Mocky », collez l'adresse, authentification OAuth. |
| **Claude Code** | Une ligne, puis `/mcp` dans Claude Code pour donner votre accord. |

```bash
claude mcp add --transport http --scope user mocky https://<votre-mocky>/mcp
```

Claude Code est le seul à accepter un connecteur en une ligne : claude.ai,
Claude Desktop et ChatGPT n'ont ni lien d'installation ni fichier pour un
connecteur distant, à dessein — la personne l'ajoute dans ses propres réglages.
(Une *skill* Claude ne le peut pas non plus : une skill apprend à Claude à faire
quelque chose, elle n'ajoute pas de connecteur.) Pour Claude Desktop avec un
Mocky que les assistants ne peuvent pas joindre, voir
[Un Mocky que les assistants ne peuvent pas joindre](#un-mocky-que-les-assistants-ne-peuvent-pas-joindre).

**Le skill, facultatif et gratuit.** Sous l'adresse, **Télécharger le skill
(.zip)** donne un skill Claude construit pour cette instance
(`server/mcp/skill.js`) : le guide du connecteur et ses prompts, dans un seul
`mocky/SKILL.md`. Le connecteur fonctionne sans ; ce que le skill ajoute, c'est
d'être dans Claude *avant* tout appel d'outil — Claude pense à Mocky quand on lui
demande un flyer sans le nommer, se passe de l'appel à `mocky_guide` au premier
design, et, quand le connecteur manque, donne l'adresse de cette instance au lieu
de faire semblant de dessiner. Importez-le dans Claude sous *Personnaliser →
Skills*, ou décompressez-le dans `~/.claude/skills/` pour Claude Code. Il est
généré à partir du même guide que celui du connecteur, si bien que les deux ne
peuvent pas enseigner des choses différentes ; retéléchargez-le après une mise à
jour pour avoir le plus récent.

**Le plugin Codex, facultatif et gratuit.** Juste en dessous, **Télécharger le
plugin (.zip)** donne le même guide ET le connecteur, sous forme de plugin pour
Codex et l'application de bureau ChatGPT (`server/mcp/codex-plugin.js`). Le zip
est une petite marketplace locale (`mocky-codex/`) : ajoutez-la avec
`codex plugin marketplace add /chemin/vers/mocky-codex` — ou copiez ses dossiers
`.agents` et `plugins`, côte à côte, dans votre dossier personnel et redémarrez
l'application de bureau — puis installez **Mocky** depuis le répertoire des
plugins. Il se connecte à votre compte à sa première utilisation, par la même
page de consentement que n'importe quel assistant ; il contient l'adresse de
cette instance et aucun secret. Il porte les deux manifestes que lit OpenAI — le
`plugin.json` portable avec `mcp.json`, et l'ancien `.codex-plugin/plugin.json`
avec `.mcp.json` — générés à partir des mêmes valeurs. Proposé seulement là où le
connecteur a une adresse HTTPS publique : un plugin, c'est cette adresse.

Ensuite, dans tous les cas :

1. Demandez un design. La première fois, l'assistant ouvre Mocky.
   Connectez-vous si on vous le demande.
2. Mocky indique quel assistant demande l'accès, au nom de quel compte il
   agirait, et vers où vous serez renvoyé. **Autoriser** ou **Refuser** — un
   refus est transmis à l'assistant, qui cesse d'attendre.

## Clés d'assistant

Certains assistants ne passent pas par OAuth : un assistant configuré à la main
— un assistant comme Claude —, un script, une tâche planifiée. Pour
eux, un compte peut créer une **clé d'assistant** : une clé fixe qui agit comme
ce compte sur `/mcp`, et nulle part ailleurs. Tout le reste de cette page vaut
encore pour elle — l'interrupteur, la liste d'accès, le quota quotidien du
compte et son travail unique à la fois, la maintenance.

### Les deux niveaux

| Niveau | Ce qu'il atteint |
|---|---|
| **Lecture seule** | `mocky_guide`, `list_projects`, `get_project`, `get_design`, `get_screenshot`, `export_screen`, `check_document`, `list_templates`, `list_visual_families`, `suggest_visual_families`, `audit_design`, `audit_project`, `search_free_images`, `search_sprixy_assets` — les outils qui ne modifient rien dans le compte. Aucun autre outil n'est listé ni appelable, et aucun prompt n'est proposé. |
| **Lecture + écriture** | Tous les outils permis au compte, comme avec une connexion OAuth. |

La liste de lecture est **fermée**, dans le code (`server/mcp/levels.js`) : un
outil ajouté plus tard à Mocky compte comme un outil qui écrit tant qu'il n'y
est pas déclaré. Avec une clé en lecture seule, `audit_design` ne modifie rien
— mais avec `deep: true` il fait un appel au modèle de Mocky, payé par
l'instance, comme tout audit —, `search_free_images` utilise les photothèques
de l'instance, et `get_design` peut attendre un travail que le même compte a
lancé ailleurs.

Le niveau d'une clé ne se modifie pas : révoquez-la et créez-en une autre.

### En créer une

1. L'administrateur active **Autoriser les clés d'assistant** dans Admin →
   Assistants (MCP), et met le compte sur la liste (ou l'ouvre à tous les
   comptes).
2. Connecté avec ce compte, **Réglages → Assistants connectés → Clés
   d'assistant** : un nom, un niveau (lecture seule sauf autre choix), une
   expiration (jamais, 7, 30, 90 ou 365 jours), et de nouveau le mot de passe du
   compte — une clé dure plus longtemps qu'une session. Un compte qui se connecte
   seulement par SSO n'a pas de mot de passe ici, et sa session suffit : pour ce
   compte, une session restée ouverte permet à elle seule de créer une clé qui
   lui survivra. Ne mettez un tel compte sur la liste que s'il a besoin d'un
   assistant, et vérifiez ses clés au moindre doute sur l'une de ses sessions.
3. La clé est affichée **une seule fois**, avec un bouton pour la copier et la
   ligne pour Claude Code. Mocky n'en garde que l'empreinte (SHA-256) :
   personne, administrateur compris, ne peut la réafficher. Une clé perdue se
   révoque et se remplace.

Cinq clés au plus par compte, mille par instance.

**Pour un assistant à part, un compte à part.** Un administrateur le crée
(Admin → Utilisateurs) avec un mot de passe long et aléatoire, l'ajoute à la
liste, s'y connecte une fois pour créer la clé, et donne la clé à l'assistant.
La clé atteint alors les projets de ce compte et de personne d'autre. Le mot de
passe ne sert qu'à créer des clés ; gardez-le long, car dix mots de passe faux
gèlent le compte — ses clés comprises — pendant quinze minutes.

Un administrateur ne crée jamais de clé pour un autre compte. Une clé agit comme
le compte qui l'a créée, depuis sa propre session — la même règle qu'un accord
OAuth —, et la page d'administration peut révoquer une clé mais jamais en
afficher ni en créer une (X8).

### L'utiliser

L'assistant envoie la clé dans l'en-tête `Authorization`, sur
`${MOCKY_ORIGIN}/mcp` :

```http
Authorization: Bearer mocky_ak_…
```

Pour Claude Code, en une ligne :

```bash
claude mcp add --transport http --scope user mocky https://<votre-mocky>/mcp --header "Authorization: Bearer <clé>"
```

Une clé n'est jamais lue dans une adresse ni dans un cookie, et n'ouvre rien
d'autre que `/mcp` : ce n'est pas une session. Derrière un proxy inverse,
réglez `TRUST_PROXY` (voir le [déploiement](deployment.md)) : les clés fausses
sont comptées par adresse, et sans lui toutes les requêtes semblent venir du
proxy.

**Une clé que l'assistant continue d'envoyer après son expiration ou sa
révocation échoue à chaque appel**, et Mocky ne peut pas distinguer ces échecs
de tentatives de devinette — c'est pourquoi tous les refus se ressemblent. Après
dix, l'adresse est gelée sur le chemin des clés pendant quinze minutes, et
chacun est une ligne `mocky auth failure` : avec la prison de
`deploy/fail2ban/` (`maxretry = 10` en dix minutes, `bantime = 1h`), fail2ban
bannit alors l'adresse de tout Mocky pendant une heure. Si l'assistant sort par
la même adresse que le navigateur de son propriétaire — la même machine, la
même connexion à la maison ou au bureau —, le propriétaire perd l'accès lui
aussi. Retirez donc une clé de la configuration de l'assistant quand vous la
révoquez, et remplacez une clé avant qu'elle expire. Une clé suspendue par
l'interrupteur n'est pas comptée : rien n'est comparé.

### La révoquer

- **La personne** : Réglages → Assistants connectés → **Révoquer**. Elle cesse
  de fonctionner à l'appel suivant.
- **L'administrateur** : la liste **Clés d'assistant** dans Admin → Assistants
  (MCP) → **Révoquer**.
- Retirer le compte de la liste, ou supprimer le compte, supprime ses clés.
- Couper le serveur MCP, ou **Autoriser les clés d'assistant**, **suspend**
  toutes les clés ; elles refonctionnent quand on le rallume.
- Une clé expirée est refusée, et reste dans la liste, marquée expirée, pendant
  trente jours.
- **Réinitialiser le mot de passe du compte** (Admin → Utilisateurs) le
  déconnecte partout, mais ne révoque **ni ses clés d'assistant ni ses
  connexions OAuth** : ni l'une ni l'autre n'est une session. Quand la
  réinitialisation vient d'un doute sur le compte, révoquez ses clés et coupez
  ses connexions à la main, dans Admin → Assistants (MCP).

Chaque création et chaque révocation figure au journal d'audit, avec le nom et
le niveau de la clé — jamais la clé.

## Comment c'est protégé

- **La session Mocky décide de qui vous êtes.** La page d'autorisation OAuth
  envoie le navigateur vers la page de consentement de Mocky ; aucun mot de
  passe n'est jamais saisi pour un assistant, et rien n'est accordé sans le clic.
- **OAuth 2.1 avec PKCE (S256)**, enregistrement dynamique des clients, et des
  jetons liés à une seule ressource (RFC 8707) : un jeton émis pour une autre
  adresse est refusé.
- **Les jetons de rafraîchissement tournent**, et un ancien présenté à nouveau
  révoque sa connexion — c'est à cela que ressemble un jeton volé.
- **L'accès est relu à chaque appel**, pas au moment où le jeton a été émis.
- **Rien de privé ne sort** : les notes d'un écran n'atteignent jamais un
  assistant, ni une clé, ni les données d'un autre compte ; un projet qui n'est
  pas le vôtre répond comme un projet qui n'existe pas.
- **Aucune requête sortante.** Le serveur MCP ne va jamais chercher ce qu'un
  client désigne : il n'ajoute rien à la surface du
  [garde SSRF](architecture/invariants.md).

- **Un écran servi seul reste isolé.** L'adresse de l'aperçu vivant sert du
  code écrit par un modèle depuis l'origine même de Mocky ; elle répond donc
  avec `Content-Security-Policy: sandbox allow-scripts` : une origine opaque,
  ni cookie ni stockage, quel que soit celui qui l'ouvre.

- **Une clé d'assistant est gardée comme un jeton.** 256 bits aléatoires
  derrière le préfixe `mocky_ak_`, stockés seulement sous forme d'empreinte et
  comparés en temps constant. Une clé inconnue, fausse, expirée, révoquée ou
  suspendue reçoit exactement la réponse d'un jeton OAuth invalide ; dix échecs
  gèlent l'adresse, et la clé, pendant quinze minutes, et chacun est une ligne
  `mocky auth failure` que le filtre fail2ban de `deploy/fail2ban/` reconnaît
  déjà. Une clé en lecture seule n'atteint qu'une liste fermée d'outils.

Les règles sont écrites dans la [série X](architecture/invariants.md) des
invariants, X5 et X6 pour l'exécuteur, X7 pour l'aperçu vivant, X8 et X9 pour
les clés d'assistant.

## Un Mocky que les assistants ne peuvent pas joindre

Claude et ChatGPT se connectent depuis leurs propres serveurs : un Mocky sur un
réseau local, derrière un VPN, ou avec un certificat que seules vos machines
reconnaissent, leur est inaccessible. Un client qui tourne **sur votre
machine** — Claude Desktop, Claude Code — peut en revanche lancer un programme
local, et `bridge/mocky-mcp.js` est ce programme : il parle stdio au client et
HTTPS au `/mcp` de Mocky, et relaie chaque message sans le modifier. Mocky
reste le serveur : même interrupteur, même liste, même page de consentement.

- **Prérequis.** Le serveur MCP activé, ce qui demande toujours une origine
  `https://` — un certificat de votre propre autorité convient : donnez-le à
  Node avec `NODE_EXTRA_CA_CERTS`, jamais en désactivant les vérifications.
  Node 22.12+ sur la machine, et les fichiers du pont (le dossier `bridge/` de
  ce dépôt, avec `npm install` lancé dedans).
- **Claude Desktop** — dans `claude_desktop_config.json` :

  ```json
  {
    "mcpServers": {
      "mocky": {
        "command": "node",
        "args": ["/chemin/vers/mocky/bridge/mocky-mcp.js", "--url", "https://mocky.lan"],
        "env": { "NODE_EXTRA_CA_CERTS": "/chemin/vers/votre-ca.pem" }
      }
    }
  }
  ```

- **La première fois**, votre navigateur s'ouvre sur la page de consentement de
  Mocky : connectez-vous, **Autoriser**. La réponse revient sur `127.0.0.1`
  seulement (port 33418, ou `--port`), et la connexion est gardée dans
  `~/.mocky-mcp/`, lisible par vous seul. Mocky la liste comme *Mocky bridge*
  dans Réglages → Assistants connectés, où **Déconnecter** la coupe ; le
  démarrage suivant redemande alors l'accord.
- **Sur une machine sans navigateur**, `MOCKY_MCP_BROWSER=none` affiche
  l'adresse à ouvrir ; `MOCKY_MCP_HOME` déplace `~/.mocky-mcp`.

## Développement

`MOCKY_MCP_INSECURE_LOOPBACK=1` accepte une origine `http://localhost` ou
`http://127.0.0.1`. Rien hors de la machine ne peut joindre une adresse locale :
cela ne sert qu'un client sur la même machine — Claude Code, par exemple — et les
tests de bout en bout (`tests/mcp-oauth-e2e.test.js`,
`tests/mcp-keys-e2e.test.js`). Jamais sur un serveur.
