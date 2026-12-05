# Ollaga

Des jeux rétro à plusieurs, directement dans le navigateur. Les joueurs se connectent entre eux en
pair-à-pair, sans serveur de jeu. Projet personnel, pour jouer entre amis et pour apprendre.

Le premier jeu, un jeu de bombes de 1 à 4 joueurs, est en construction. Pour l'instant : un
terrain, et un joueur qu'on déplace au clavier (flèches ou ZQSD).

## Jouer

<https://dioux-ju.github.io/ollaga/>

## Lancer en local

Il faut Node 22 (22.18 ou plus récent) ou Node 24 (24.12 ou plus récent).

| Commande            | Effet                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| `npm install`       | installe les dépendances (une fois)                                   |
| `npm run dev`       | lance le site en développement ; l'adresse s'affiche dans le terminal |
| `npm run test:unit` | lance les tests, et les relance à chaque modification                 |
| `npm run build`     | vérifie les types puis construit le site dans `dist/`                 |

Le site est servi sous `/ollaga/`, en local comme en ligne.

## Carte du projet

Ce qui sert à tous les jeux est dans `src/common`. Chaque jeu a son dossier dans `src/games` et
n'est téléchargé par le navigateur qu'au moment où on l'ouvre.

Le code est écrit en anglais : noms de fichiers, de fonctions, de constantes. Les commentaires et
tout ce que le joueur lit sont en français. Le [lexique](#lexique) donne la correspondance.

| Emplacement                                             | Rôle                                                                 |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/main.ts`, `src/App.vue`                            | démarrage ; choix de la vue selon l'adresse                          |
| `src/assets/base.css`                                   | habillage minimal, couleurs du site                                  |
| `src/common/address.ts`                                 | lire le fragment de l'adresse (fonctions pures)                      |
| `src/common/composables/useAddress.ts`                  | l'adresse courante, réactive                                         |
| `src/common/components/`                                | composants atomiques : des props en entrée, des événements en sortie |
| `src/common/views/`                                     | l'accueil (liste des jeux) ; le chargement d'un jeu                  |
| `src/games/index.ts`                                    | le registre des jeux                                                 |
| `src/games/loading.ts`                                  | charger un jeu et dire comment ça s'est passé                        |
| `src/games/bombs/`                                      | le jeu de bombes (détaillé plus bas)                                 |
| `public/spike-p2p/`                                     | le brouillon du test p2p, servi tel quel                             |
| `.github/workflows/deploy.yml`                          | construction et mise en ligne automatiques                           |
| `docs/superpowers/`                                     | la spec du jeu et le plan de chaque étape                            |
| `vite.config.ts`, `tsconfig*.json`, `eslint.config.ts`… | réglages des outils (squelette généré par create-vue)                |

Les tests sont rangés à côté du code qu'ils vérifient, dans des dossiers `__tests__`.

### Le jeu de bombes

Trois couches qui ne se mélangent pas. La **simulation** calcule : elle connaît les règles et
n'affiche rien. Le **rendu** dessine l'état qu'on lui donne, sans rien décider. Un petit
**branchement** les relie au clavier et au temps. Les chemins partent de `src/games/bombs/`.

| Emplacement              | Rôle                                                                           |
| ------------------------ | ------------------------------------------------------------------------------ |
| `simulation/`            | les règles, en TypeScript pur : ni Vue, ni Three.js, ni page, ni horloge       |
| `simulation/settings.ts` | tous les réglages de jeu : vitesse, pas de temps, tailles de grille            |
| `simulation/arena.ts`    | la grille : piliers, mur d'enceinte, coin de départ de chaque joueur           |
| `simulation/movement.ts` | la règle de déplacement d'un joueur, aide au virage comprise                   |
| `simulation/match.ts`    | l'état d'une partie ; la faire avancer d'un pas ; la décrire en texte          |
| `rendering/`             | l'affichage 3D (Three.js) ; ce dossier ne connaît pas Vue                      |
| `rendering/framing.ts`   | placer la caméra pour que tout le terrain tienne à l'écran                     |
| `rendering/gameScene.ts` | le sol, les piliers, le mur, les joueurs, les lumières                         |
| `localGame.ts`           | le branchement : à chaque image, jouer les pas dus puis demander le dessin     |
| `loop.ts`                | le temps : le convertir en pas fixes ; appeler une fonction à chaque image     |
| `keyboard.ts`            | les touches tenues, traduites en une commande                                  |
| `views/`, `composables/` | l'écran du jeu, et ce qui le relie au reste : démarrer, arrêter, dire l'erreur |

Une règle ESLint (`ollaga/pure-simulation`) interdit à `simulation/` d'importer Vue, Three.js ou
un fichier d'un autre dossier, et d'utiliser la page, l'horloge ou `Math.random`.

## Je veux changer…

- **Ajouter un jeu** : créer son dossier dans `src/games/`, puis l'inscrire dans
  `src/games/index.ts`. L'accueil et le chargement à la demande suivent tout seuls.
- **L'accueil** : `src/common/views/HomeView.vue`.
- **Les couleurs du site** : `src/assets/base.css`.
- **La mise en ligne** : `.github/workflows/deploy.yml`.

Dans le jeu de bombes (`src/games/bombs/`) :

- **La vitesse, l'aide au virage, les tailles de grille** : `simulation/settings.ts`. Tous les
  réglages de jeu sont là, et nulle part ailleurs.
- **Les touches** : `keyboard.ts`.
- **Les couleurs, la hauteur des piliers, la forme du joueur** : les constantes en tête de
  `rendering/gameScene.ts`.
- **La caméra** (inclinaison, champ de vision, marge autour du terrain) : `rendering/framing.ts`.

## Glossaire

- **Hôte** : le joueur dont le navigateur fait tourner la partie et l'envoie aux autres.
- **Morceau** (_chunk_) : un fichier JavaScript produit par la construction du site. Le navigateur
  ne télécharge un morceau que lorsqu'il en a besoin.
- **Fragment d'adresse** : la partie de l'adresse après le `#` (par exemple `#/bombes`). Elle dit
  quelle vue afficher.
- **Scène** : le monde 3D, c'est-à-dire les objets et les lumières que la caméra regarde.
- **Pas de simulation** (`tick` dans le code) : la plus petite avancée de la partie, de durée fixe
  (1/60 de seconde). Les règles ne connaissent pas d'autre unité de temps : la partie est la même
  sur tous les écrans.
- **Aide au virage** (`CORNER_TOLERANCE`) : le glissement automatique d'un joueur vers un couloir
  quand il tourne un peu trop tôt ou un peu trop tard.
- **Lissage de l'image** : entre deux pas, le joueur est dessiné entre ses deux dernières
  positions. Le mouvement reste fluide sur un écran qui affiche plus de 60 images par seconde.

Le glossaire complet est à la fin de la
[spec du jeu de bombes](docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md#glossaire).

## Lexique

Les documents et les commentaires parlent français, le code parle anglais. Un mot français
correspond toujours au même mot anglais.

| Français                                       | Dans le code                          |
| ---------------------------------------------- | ------------------------------------- |
| jeu (le logiciel : le jeu de bombes)           | `game`                                |
| partie (ce qu'on joue, du début à la fin)      | `match`                               |
| état de la partie                              | `state`                               |
| pas de simulation                              | `tick`                                |
| avancer la partie d'un pas                     | `advance`                             |
| réglages                                       | `settings`                            |
| terrain                                        | `arena`                               |
| grille                                         | `grid`                                |
| case                                           | `tile`                                |
| vide, mur, pilier                              | `EMPTY`, `WALL`, `PILLAR`             |
| case libre (où l'on peut marcher)              | `walkable`                            |
| couloir                                        | `corridor`                            |
| joueur                                         | `player`                              |
| place (le numéro d'un joueur dans la partie)   | `slot`                                |
| point de départ                                | `spawnPoint`                          |
| regard (la direction où le joueur est tourné)  | `facing`                              |
| haut, bas, gauche, droite                      | `'up'`, `'down'`, `'left'`, `'right'` |
| commande (ce qu'un joueur demande pour un pas) | `command`                             |
| déplacer                                       | `move`                                |
| aide au virage                                 | `CORNER_TOLERANCE`                    |
| pas fixe                                       | `FixedTimestep`                       |
| réserve de temps                               | `accumulator`                         |
| image (une image affichée à l'écran)           | `frame`                               |
| boucle                                         | `loop`                                |
| clavier                                        | `keyboard`                            |
| rendu                                          | `rendering`, `renderer`               |
| scène                                          | `scene`                               |
| toile (la balise où Three.js dessine)          | `canvas`                              |
| cadrage                                        | `framing`                             |
| champ de vision                                | `FOV`                                 |
| inclinaison                                    | `tilt`                                |
| pion (le dessin d'un joueur)                   | `pawn`                                |
| crochet de la console (outil de développement) | `hook`                                |
| adresse                                        | `address`                             |
| accueil                                        | `home`                                |
| vue                                            | `view`                                |
| carte (celle d'un jeu, sur l'accueil)          | `card`                                |
| chargement                                     | `loading`                             |
| prêt, introuvable, erreur                      | `'ready'`, `'notFound'`, `'error'`    |

Restent en français : les commentaires, les titres des tests, les textes que le joueur lit,
l'identifiant du jeu (`bombes`) et son adresse (`#/bombes`).

La correspondance complète, fichier par fichier, est dans la
[table des noms](docs/superpowers/specs/2026-12-04-noms-en-anglais.md).

## Documents

- [Spec du jeu de bombes](docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md) : ce que le
  jeu doit faire, et comment il est construit.
- [Plans](docs/superpowers/plans/) : un plan par étape, écrit juste avant de la commencer.
- [Table des noms](docs/superpowers/specs/2026-12-04-noms-en-anglais.md) : le français des
  documents et l'anglais du code, mot par mot.

## Brouillon p2p

<https://dioux-ju.github.io/ollaga/spike-p2p/>

Un test de faisabilité de la connexion pair-à-pair : un code de salle, un carré par joueur. Il est
**jetable** et ne sert pas de base au jeu. Il reste en ligne pour refaire des essais de connexion.
