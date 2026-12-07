---
source_hash: 4dc629b3cf10
---

# Le tableau de bord d’administration

L’administration tient sur une seule page, avec un menu à gauche : la vue
d’ensemble, puis quatre groupes. Un seul flux en direct l’alimente : tout ce qui
bouge — qui est connecté, ce qui tourne, le processeur, la mémoire, la carte
graphique — se met à jour toutes les deux secondes sans recharger, et passer d’une
section à l’autre ne coûte aucune requête.

| Section | Ce qu’elle dit |
|---|---|
| **Vue d’ensemble** | Qui est là, ce qui tourne, si la machine et les fournisseurs vont bien — et, en phrases, les quelques points qui demandent une décision. |

**Comptes**

| Section | Ce qu’elle dit |
|---|---|
| **Utilisateurs** | Chaque compte, avec sa présence. **Ajouter un compte** est en haut ; **Gérer**, sur une ligne, contient tout ce qui change ce compte : son forfait, son mot de passe, **Déconnecter** (tous les appareils, mot de passe inchangé), sa suppression. En dessous, le rapport d’utilisation : les projets de chaque compte face à leur espace. Un compte sur sa propre clé porte le badge **API perso** avec le fournisseur et le modèle qu’il a déclarés (jamais la clé). |
| **Accès et forfaits** | Les règles communes à tous les comptes. Connexion : inscriptions publiques, **Clés API personnelles**, [Kosmy Board](deployment.md). Limites : le [forfait gratuit](free-plan.md) (forfait des nouveaux comptes, plafond quotidien), **Tester avec mon compte** pour l’essayer vous-même, et **Espace des projets** (combien de Mo les projets de chaque compte peuvent prendre sur le serveur, 0 pour aucune limite ; un compte plein peut toujours supprimer). |
| **Sessions** | Chaque navigateur connecté : compte, appareil, adresse, ouverture, dernière utilisation. Chacun peut être fermé. |

**Modèles et médias**

| Section | Ce qu’elle dit |
|---|---|
| **Modèles de texte** | Le modèle qui écrit les écrans, celui de Muse, celui du forfait gratuit, les [modèles au choix](#les-modèles-au-choix) et le [modèle de décision](decision-model.md). |
| **Images** | Les modèles d’images, le détourage, les clés Pexels et Pixabay, et qui peut utiliser les images générées ou libres. |
| **Vidéos** | Le modèle qui fabrique les clips au défilement, leur découpage, et qui peut en utiliser. |
| **Motion Ultra** | Films et séries d’images : l’interrupteur, qui a droit à quoi, la puissance de rendu et le worker. Voir [Motion Ultra](motion-ultra.md). |
| **Sources d’inspiration** | Les [galeries que Muse lit](muse/inspiration-engine.md#le-registre). |

**Suivi**

| Section | Ce qu’elle dit |
|---|---|
| **Activité en direct** | Chaque compte, connecté ou non : état, où il se trouve, ce qu’il fait maintenant, ce qu’il a fait dans l’heure. Un graphique par type et un fil des travaux terminés. |
| **État des fournisseurs** | Comment les fournisseurs de texte, d’images et de vidéo ont répondu sur la dernière heure. Leurs réglages sont sous *Modèles et médias*. |
| **Dépenses** | Ce que coûtent les modèles de texte, par jour, mois, compte, projet, modèle ou fournisseur ; les modèles de chaque projet ; le tableau des prix. Voir [Dépenses](#dépenses). |
| **Système** | Processeur, mémoire, retard de la boucle d’événements, carte graphique, disque, worker de rendu des films. |
| **Journal d’audit** | Qui a fait quoi : connexions et échecs, comptes, sessions, réglages, maintenance, annonces, migrations. |

**Instance**

| Section | Ce qu’elle dit |
|---|---|
| **Assistants (MCP)** | Si Claude, ChatGPT ou un autre client MCP peut agir dans Mocky au nom d’un compte : les prérequis HTTPS, l’interrupteur, qui peut se connecter, si les comptes peuvent créer des clés d’assistant, et chaque connexion active et chaque clé d’assistant avec de quoi la couper — voir [Connecter un assistant](mcp.md). |
| **Annonce** | Un message affiché à tout le monde sous l’en-tête, tout de suite ou à partir d’une date programmée, avec une fin facultative — et des dates dans le texte affichées dans le fuseau de chaque lecteur. |
| **Maintenance et migration** | La lecture seule, et le passage à un autre serveur — voir [Maintenance et migration](migration.md). |

Un réglage est une **carte repliée** : son nom, à quoi il sert, et à droite ce qui
est réglé en ce moment. Une section se lit donc comme une liste de réponses ;
cliquez sur une carte pour ouvrir son formulaire. Un point vert veut dire réglé, un
point vide laissé vide exprès, un point orange à regarder. Refermer une carte garde
ce que vous avez tapé.

Le code est dans `server/admin/` (un fichier par magasin, chacun s’explique en
tête) et `src/components/admin/` (`sections.ts` est le menu, `parts.tsx` le titre
et les cartes).

## Rechercher un réglage

La barre de recherche en haut du menu trouve n’importe quel réglage, quelle que
soit la section qui le contient. Tapez un mot dont vous vous souvenez : le nom
du réglage (« inscriptions »), un fournisseur (« Pexels », « OpenRouter »,
« Jev ») ou ce qu’il fait (« quota », « lecture seule »). Appuyez sur `/`
n’importe où sur la page pour y placer le curseur.

- **Les deux langues fonctionnent.** Sur la page en français, « signups »
  trouve **Inscriptions**. Les accents et les majuscules ne comptent pas.
- **Chaque mot doit correspondre**, au début d’un mot : « clé openrouter »
  trouve les modèles de texte et le modèle de décision.
- **Choisir un résultat** ouvre sa section et sa carte, fait défiler jusqu’à elle
  et l’entoure un instant. Les flèches parcourent les résultats, Entrée en ouvre
  un, Échap efface.

La liste des réglages est dans `src/components/admin/settingsIndex.ts`. Un test
exige que chaque bloc marqué sur la page (`data-admin-setting`) y figure, et que
chaque entrée de la liste soit sur la page.

## La présence

« Connecté » demande un signal du navigateur. La génération tourne dans le
navigateur et le serveur ne fait que relayer l’appel au modèle : quelqu’un qui lit
son canevas n’envoie rien pendant des minutes. Chaque onglet connecté envoie donc
un battement toutes les 30 secondes : un identifiant aléatoire propre à l’onglet,
le nom de l’écran où il se trouve (projets, un projet, design, médias, réglages,
admin), et s’il est au premier plan. Rien d’autre — jamais un projet, un écran ni
quoi que ce soit de saisi.

| État | Signification |
|---|---|
| **Actif** | Un onglet est au premier plan, ou le compte a fait une requête dans la dernière minute. |
| **En arrière-plan** | Un onglet est ouvert mais caché. |
| **Hors ligne** | Aucun battement depuis 150 secondes, ou le dernier onglet a été fermé. |

150 secondes et non 30, parce que tous les grands navigateurs ralentissent les
minuteries d’un onglet caché à une par minute. Fermer un onglet envoie un au revoir
(`sendBeacon`) : le compte passe hors ligne tout de suite plutôt que deux minutes
plus tard.

Le battement ne compte pas comme une activité, et il reste permis pendant la
maintenance : il n’écrit rien, et le refuser afficherait tout le monde hors ligne
précisément quand l’administrateur veut voir qui est encore là.

## L’activité

Le serveur observe les requêtes qui sont du travail et note qui, quel type, quel
fournisseur, combien de temps et comment cela s’est terminé :

| Type | Requêtes |
|---|---|
| Mocky | `/__provider/api/chat` — génération, modification, réparation, polissage, correction d’accessibilité, planificateur, lecture de site, DESIGN.md, storyboard, choix de photos |
| Muse | dossier, contrôle qualité, audit SEO/accessibilité |
| Images | `/api/images/generate` |
| Photos libres | recherche, choix, import |
| Clips vidéo | `/api/videos/generate` |
| Films Motion Ultra | composition, variantes, mise en file — et le rendu lui-même, pour les minutes passées dans le worker |

**Le type d’action seulement.** Aucun prompt, brief, nom de projet ni texte
d’erreur de fournisseur n’est jamais enregistré — un message d’erreur peut citer le
prompt qu’il refuse, alors la fin est réduite à un mot (`réussi`, `annulé`,
`limité`, `refusé`, `délai dépassé`, `indisponible`, `invalide`, `échec`) et un
statut HTTP. Ce à quoi sert un appel au modèle voyage dans `x-mocky-purpose`, lu
dans une liste fermée : l’en-tête vient d’un navigateur, et une chaîne libre
mettrait les mots d’un appelant sur l’écran de l’administrateur.

En mémoire, une heure. Un redémarrage l’oublie.

Sous `npm run dev`, c’est Vite qui relaie les appels au modèle : les générations
n’atteignent pas le processus Express et n’apparaissent pas ; l’écran Activité le
dit. En production, tout est suivi.

## La machine

Mesurée toutes les 5 secondes, gardée une heure en mémoire. Trois périmètres,
chacun sur son propre graphique :

- **le processus** — le Node de Mocky ;
- **le conteneur**, s’il y en a un — Mocky et tout ce qu’il lance (le Chromium de
  Muse, les serveurs MCP, ffmpeg) ; c’est sur ce chiffre que s’applique une limite
  Docker ;
- **la machine** — quand Mocky ne tourne pas dans un conteneur.

Dans un conteneur, les pourcentages sont calculés sur les limites du cgroup, pas
sur le matériel : sur un hôte de 32 cœurs limité à deux, un processus bloqué à son
plafond afficherait sinon 6 %. La mémoire du conteneur est la mémoire de travail
(usage moins le cache disque inactif) — le chiffre de `docker stats`, celui que
pèse le noyau.

Le retard de la boucle d’événements (99e centile) est la réactivité du serveur :
sous 50 ms c’est du bruit, au-delà de 200 ms chaque requête attend et la vue
d’ensemble le signale.

## La carte graphique

Mocky ne dessine rien sur un GPU. La carte est affichée parce qu’une instance
partage souvent sa machine avec quelque chose qui s’en sert — un Stable Diffusion
WebUI ou un ComfyUI local, un LLM local. C’est **toute la carte**, pas la part de
Mocky.

Ce qui est interrogé, dans l’ordre, sans rien installer :

| Source | Où | Ce qu’elle donne |
|---|---|---|
| `nvidia-smi` | Linux, Windows ; Docker avec le NVIDIA Container Toolkit | utilisation, VRAM, température, consommation |
| sysfs | Linux, AMD (`amdgpu`) | utilisation, VRAM |
| `ioreg` | macOS, GPU Apple | utilisation |
| registre + `typeperf` | Windows, tout fabricant | utilisation (le chiffre du Gestionnaire des tâches), VRAM |

Trois réponses sont possibles. **Un chiffre**, quand une source sait mesurer la
carte. **Non mesurable**, quand une carte est là et que rien ne dit à quel point
elle travaille — une carte NVIDIA sans `nvidia-smi`, un iGPU Intel sous Linux ;
l’écran dit laquelle et pourquoi, car « pas de GPU » sur une machine qui en a un
envoie chercher le mauvais problème. **GPU non présent**, quand il n’y en a pas —
les puces d’affichage des serveurs (ASPEED, Matrox) et des machines virtuelles ne
comptent pas.

La carte est lue toutes les 5 secondes quand quelqu’un a le tableau de bord ouvert,
une fois par minute sinon ; `typeperf` prend environ trois secondes par lecture et
presque aucun processeur.

Dans Docker, une carte NVIDIA n’est visible qu’avec le NVIDIA Container Toolkit sur
l’hôte et `docker-compose.gpu.yml` par-dessus le fichier habituel — voir
[Déploiement](deployment.md#la-carte-graphique-dans-docker).

## La santé des fournisseurs

Mesurée sur les vrais appels des utilisateurs — aucune requête de test. Par type
et fournisseur, sur la dernière heure : appels, échecs et taux d’échec, temps
jusqu’au premier octet, durée médiane et au 95e centile, dernier événement.

- **Les annulations ne comptent pas.** Un utilisateur qui appuie sur Stop n’est pas
  une panne.
- **Les requêtes invalides ne comptent pas** (un 4xx, souvent la validation de
  Mocky elle-même — un prompt vide refusé en 2 ms). Elles sont affichées à côté des
  échecs.
- **Les durées ne portent que sur les appels réussis.** Un refus renvoyé en 40 ms
  ferait paraître rapide un fournisseur en panne.
- **La clé du navigateur** d’un utilisateur est nommée par l’hôte visé et marquée
  **API perso** : cela distingue « notre compte OpenRouter échoue » de « l’Ollama
  d’Alice est tombé ».

Un fournisseur qui échoue sur au moins 20 % de ses appels, au moins deux fois, met
son entrée du menu en rouge et obtient une ligne dans la vue d’ensemble.

## Les modèles au choix

Admin → Modèles de texte → Modèles au choix : jusqu’à **quatre modèles** proposés
en plus du modèle de génération, chacun avec un nom, son fournisseur, son modèle et
**qui peut le choisir** — tout le monde, ou les comptes que vous cochez. Un modèle
n’est d’abord proposé à personne, puisque ses appels sont facturés à l’instance.

Un compte autorisé choisit son modèle dans le composeur ou dans Réglages. Il écrit
alors les écrans, les retouches et les corrections de ce compte, sur tous ses
appareils et pour un assistant connecté par MCP. Muse garde son modèle quand vous en
avez réglé un. Retirez un compte de la liste et son prochain appel revient au modèle
de l’instance ; un compte au forfait gratuit reste sur le modèle gratuit, quoi que
dise la liste.

Un second modèle du fournisseur qu’utilise déjà le profil de génération n’a pas
besoin de clé : celle de ce profil sert, à la même adresse seulement.

## Retirer un fond

Admin → Images → **Détourage** règle le modèle du bouton **Détourer**
des images, dans la visionneuse de la bibliothèque et dans `Changer les médias…` d’un
écran. L’image détourée est une nouvelle image ; l’original reste.

- **fal.ai** (BiRefNet par défaut, Bria RMBG…) : un modèle fait pour cela, qui garde
  les pixels du sujet et rend une vraie transparence. La clé fal d’un profil d’images
  sert aussi ici.
- **rembg**, sur une machine à vous : le même genre de modèle, gratuit. Lancez
  `rembg s` là où Mocky peut le joindre.
- **Aucun** (par défaut) : le modèle d’images de l’instance fait de son mieux — celui
  d’édition, ou celui du contenu s’il accepte une image. Il repeint le sujet sur une
  couleur unie que Mocky rend ensuite transparente ; il peut donc retoucher un détail.

Le détourage suit la liste des comptes autorisés à générer des images.

## Les sessions

Un jeton de session est l’identifiant lui-même : il n’atteint donc jamais le
tableau de bord, où une session est affichée et fermée par une empreinte de son
jeton. Ce qu’une session retient de l’appareil est un résumé de l’agent utilisateur
(« Firefox 131 · Windows »), jamais l’en-tête, plus l’adresse et l’heure
d’ouverture. Les sessions ouvertes avant cette version n’ont ni l’un ni l’autre.

Votre propre session ne se ferme pas d’ici — déconnectez-vous, ce qui efface aussi
le cookie. **Déconnecter**, dans Utilisateurs, ferme toutes les sessions d’un
compte (le vôtre : toutes sauf celle-ci) ; le mot de passe ne change pas.

## Le journal d’audit

Conservé sur le disque, contrairement à tout le reste ici, parce qu’il répond à des
questions posées après coup. `audit.jsonl` dans le dossier de données, un objet
JSON par ligne, les 2 000 dernières entrées ; il voyage avec une migration comme
tous les autres fichiers.

Une entrée ne contient jamais un mot de passe, une clé, un jeton, un prompt ni la
VALEUR d’un réglage : un réglage modifié note quels champs ont changé, si bien que
« la clé du fournisseur d’images a été remplacée » se voit et que la clé ne se voit
pas. Tout détail dont le nom évoque un secret est écarté, quel que soit l’appelant.
Une connexion échouée note le nom de compte essayé, jamais le mot de passe essayé.

## L’annonce

Rangée dans `config.json` à côté de l’état de maintenance et publiée par
`GET /api/config`, que chaque onglet interroge déjà toutes les minutes et qu’un
visiteur déconnecté lit aussi. Texte brut, 500 caractères au plus, un ton
information ou avertissement, et une date de fin facultative — une annonce sur le
redémarrage de ce soir encore affichée la semaine prochaine apprend aux gens à ne
plus lire le bandeau.

Elle peut commencer tout de suite ou à la date choisie, jusqu’à un an à l’avance.
Avant son début, personne ne la voit sauf le tableau de bord, où elle apparaît
comme *programmée* ; la durée se compte à partir du début, si bien que « 4 heures à
partir de vendredi 20 h » se termine à minuit. Il y a une annonce à la fois :
publier ou programmer remplace l’annonce actuelle.

**Les dates du texte s’affichent dans le fuseau de chaque lecteur.** *Insérer une
date* place un instant dans le message — `{{datetime:2026-09-29T01:22:00.000Z}}`,
ou `date:` / `time:` pour une moitié — et chaque navigateur l’écrit sur sa propre
horloge et dans la langue de l’interface : « Mise à jour prévue le 29/09/2026 à
03h22 » à Paris, « …le 28/09/2026 à 21h22 » à Montréal. Le survol nomme le fuseau.
Écrire l’heure de l’administrateur dans le texte ne serait juste que pour ceux qui
partagent son fuseau. Le serveur refuse une date illisible plutôt que d’afficher
`{{date:demain}}` à tout le monde (`server/admin/announcement.js`,
`src/lib/announcementText.ts`).

Chacun peut la masquer. Un nouveau texte reçoit un nouvel identifiant et revient
chez tous ; changer seulement le début ou la fin garde l’identifiant, pour qu’une
coquille corrigée dans une date ne fasse pas revenir un bandeau que tout le monde a
fermé.

## Dépenses

**Admin → Dépenses** répond aux deux questions d’un administrateur qui paie une
clé : *quel modèle ce projet a-t-il utilisé*, et *où est passé l’argent ce
mois-ci*. Elle lit un registre que le serveur tient de chaque appel à un modèle de
texte (`server/admin/spend.js`) : le jour, le compte, le projet ouvert dans le
navigateur, le fournisseur, le modèle, la clé utilisée (celle de l’instance ou
celle de la personne), les jetons envoyés et reçus, et le prix. **Aucun
contenu** — ni prompt, ni réponse (D1).

- **Période** — 7 jours, 30 jours, 12 mois, tout.
- **Regrouper par** — jour, mois, compte, projet, modèle ou fournisseur. Chaque
  colonne se trie : appels, jetons en entrée, jetons en sortie, coût.
- **Modèles par projet** — pour chaque compte, chaque projet et les modèles qu’il
  a utilisés, la clé personnelle marquée **API perso**.
- **Prix des modèles** — en dollars par million de jetons, pour les modèles dont
  le fournisseur ne dit pas ce qu’il a facturé.

D’où vient le prix :

- **Du fournisseur, quand il l’annonce.** OpenRouter renvoie ce qu’il a facturé
  avec chaque réponse ; ce chiffre est cru tel quel — aucun tableau ne connaît une
  remise, un prompt en cache ou un choix de routage.
- **Du tableau sinon**, appliqué à la lecture de la page : corriger un prix
  corrige le passé. Un modèle sans prix fait dire au total *incomplet* au lieu de
  compter comme gratuit. Les prix sont par fournisseur **et** par modèle — un même
  modèle vendu par deux fournisseurs a deux prix.
- **Récupérer les prix des fournisseurs** remplit le tableau à partir des quatre
  fournisseurs qui publient un catalogue (`server/admin/prices.js`) : OpenRouter
  et Hugging Face (publics ; pour Hugging Face, le fournisseur d’inférence que nomme
  l’identifiant du modèle, ou le choix `:cheapest` / `:fastest` du routeur),
  Together et xAI (avec la clé enregistrée dans Fournisseurs). OpenAI, Anthropic,
  Gemini, Mistral, DeepSeek, Groq, Fireworks, Cerebras, Moonshot et Ollama Cloud
  ne publient aucun prix par leur API : l’import les nomme, et leurs prix se
  saisissent à la main. Un prix saisi n’est jamais remplacé par un import ; le
  tableau dit d’où vient chaque prix et de quand.
- **xAI** annonce aussi ce qu’il a facturé avec chaque réponse
  (`cost_in_usd_ticks`), et il est cru comme OpenRouter.
- **Les jetons** sont le décompte du fournisseur. OpenAI et OpenRouter le donnent
  en flux sur demande (`stream_options`) ; un fournisseur qui n’en envoie pas est
  estimé à quatre caractères par jeton, et le total dit combien d’appels l’ont été.

Un appel sur **la clé personnelle** de quelqu’un n’est compté que par modèle et par
projet — ses jetons et son prix le regardent, et « API perso + le modèle » est ce
qu’on a promis de montrer à l’administrateur (F4). La page montre ces appels à
part, jamais dans un total.

Le projet est celui qui est ouvert dans le navigateur (`x-mocky-project`, envoyé
aussi par l’exécuteur MCP pour sa tâche). Il range et n’autorise rien : la page
affiche le nom actuel du projet, « projet supprimé » quand il n’existe plus, et
« hors projet » pour un appel fait hors de tout projet.

Sur disque : `spend.jsonl`, une ligne par appel, réécrit en une ligne par jour ×
compte × projet × modèle dès qu’il atteint 20 000 lignes — il grandit avec ce qui
s’est passé, pas avec le nombre de fois. Le tableau des prix est
`spend-prices.json`.

## Ce que cela coûte

- **Une réponse ouverte par tableau de bord ouvert**, un envoi toutes les
  2 secondes (Server-Sent Events : aucune dépendance, reconnexion automatique,
  passe un proxy inverse ; Nginx reçoit `X-Accel-Buffering: no`).
- **Un battement par onglet toutes les 30 secondes.**
- **Une mesure toutes les 5 secondes**, une poignée d’appels système. Le GPU lance
  un processus seulement quand le tableau de bord est ouvert, une fois par minute
  sinon, et jamais au démarrage.
- **Mémoire** : une heure de mesures (720) et 5 000 événements d’activité au plus.
- **Disque** : le journal d’audit, et le registre des dépenses (une ligne par appel, regroupées).
