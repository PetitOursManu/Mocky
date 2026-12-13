# Plans de quartier — feuille de route

Suivi de travail, pas de la documentation (même statut que `visuels.md` et
`sites-interactifs.md`). Doc utilisateur : `docs/places.md`.

## 13/12/2026 — première tranche

Demande de l'utilisateur : reprendre à notre façon l'IDÉE d'un vrai lieu dessiné
en diorama d'après les données d'OpenStreetMap, sans rien reprendre du skill
étudié (licence non commerciale, `docs/license.md`). Rien n'en est copié : ni
code, ni dessin, ni texte. Deux choix de l'utilisateur ce jour-là : une **vue en
relief** (les libellés restent à plat, ce qui lève l'objection du 28/11 sur
l'isométrique), et un **composant vivant** plutôt qu'une image.

Fait :

- `server/places/` : la question Overpass et sa réponse réduite en SCÈNE
  (contours en décimètres, hauteur, type, nom), géocodage Nominatim en file
  d'une requête par seconde avec cache, scènes rangées par leur hachage, liste
  de serveurs de carte essayés dans l'ordre ;
- un réglage admin, éteint par défaut (Admin → Images), audité ;
- `<PlaceScene>` : vue oblique, peintre du fond vers l'avant, murs éclairés
  selon leur face, toits à faîtage pour les petites maisons, clocher, fenêtres
  en tirets, arbres, ombres, eau ; rotation par quarts de tour, jour / nuit,
  entrée en levant les bâtiments ; noms de rue et épingles à plat ; crédit OSM
  inamovible ;
- la scène arrive au cadre comme un SCRIPT (`/api/places/<hash>.js`), seule
  route ouverte ;
- le lieu est lu dans la demande sans modèle (`placeQueryIn`), le run reçoit
  l'identifiant et les noms de la scène, deux notices (plan non posé, hauteurs
  supposées) ;
- l'export : les scènes que nomment les écrans sont écrites dans
  `src/components/ui/place.jsx` (`scenesFor`, `placeJsx`), avec la mention ODbL.

Regardé dans Edge sur deux vrais quartiers lus ce jour-là (Place du Tertre à
Paris, 218 bâtiments, 38 Ko ; Vieux Bassin à Honfleur, 486 bâtiments, 54 Ko) :
jour, nuit, page sombre, rotation, épingle sur une rue nommée. Un défaut trouvé
là et corrigé : le nom d'une rue en encre claire sur une rue claire, sur page
sombre. Le serveur Overpass principal répondait 502 ce jour-là : d'où la liste.

Reste :

- **les modifications** : `editScreen` ne lit pas la carte ;
- **le MCP** : le jeton du runner n'ouvre pas `/api/places` ;
- **l'aperçu réel** : la chaîne complète (CSP, script servi par le serveur)
  n'a pas été regardée dans le document d'aperçu, seulement le dessin et les
  routes séparément ;
- **la capture** : une vignette ou un PDF d'un écran qui porte un plan n'a pas
  été regardé (html2canvas sur un SVG de trois mille tracés) ;
- une vraie génération (le modèle pose-t-il le composant avec le bon
  identifiant ?) ;
- le budget disque ne compte pas `server/data/places` ;
- un dialogue pour ajouter un plan sans l'écrire dans la demande ; des cours
  intérieures ; des saisons.
