# Ollaga

Des jeux rétro à plusieurs, directement dans le navigateur. Les joueurs se connectent entre eux en
pair-à-pair, sans serveur de jeu. Projet personnel, pour jouer entre amis et pour apprendre.

Le premier jeu, un jeu de bombes de 1 à 4 joueurs, est en construction. Pour l'instant : un
terrain couvert de blocs tirés au sort, un joueur qu'on déplace au clavier (flèches ou ZQSD), et
des bombes qu'il pose avec Espace. Elles explosent en croix, cassent les blocs et éliminent le
joueur pris dans leurs flammes. Des blocs cachent des bonus (une bombe de plus, plus de portée,
plus de vitesse). Une partie dure 3 minutes au plus, et se termine par un résultat à l'écran. On
joue contre trois bots, des adversaires joués par l'ordinateur : ils creusent les blocs à la
bombe, s'abritent de leurs explosions et fuient celles des autres. Les parties à plusieurs, en
réseau, viendront ensuite.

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

| Emplacement              | Rôle                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `simulation/`            | les règles, en TypeScript pur : ni Vue, ni Three.js, ni page, ni horloge                         |
| `simulation/settings.ts` | tous les réglages de jeu : vitesse, bombes, blocs, bonus, chrono, grilles                        |
| `simulation/arena.ts`    | la grille : piliers, mur d'enceinte, départs, tirage des blocs cassables                         |
| `simulation/random.ts`   | le hasard à graine : la même graine redonne les mêmes tirages                                    |
| `simulation/movement.ts` | la règle de déplacement d'un joueur : aide au virage, bombes qui font obstacle                   |
| `simulation/bombs.ts`    | une bombe : la poser selon la règle, raccourcir sa mèche                                         |
| `simulation/blast.ts`    | l'explosion : flammes en croix, blocs et bonus détruits, chaîne, élimination                     |
| `simulation/powerUps.ts` | les bonus : les cacher sous les blocs, les faire apparaître, les ramasser                        |
| `simulation/ending.ts`   | la fin de partie : le délai avant de conclure, le résultat, le chrono                            |
| `simulation/bots.ts`     | les bots : la carte du danger, fuir, creuser ; une commande par pas, comme un clavier            |
| `simulation/match.ts`    | l'état d'une partie ; la faire avancer d'un pas ; la décrire en texte                            |
| `rendering/`             | l'affichage 3D (Three.js) ; ce dossier ne connaît pas Vue                                        |
| `rendering/framing.ts`   | placer la caméra pour que tout le terrain tienne à l'écran                                       |
| `rendering/instances.ts` | poser des copies d'une même forme sur des cases, fixes ou changeantes                            |
| `rendering/gameScene.ts` | le terrain, les blocs, les bombes, les flammes, les bonus, les joueurs                           |
| `localGame.ts`           | le branchement : à chaque image, jouer les pas (clavier et bots), résumer, dessiner ; la relance |
| `summary.ts`             | le résumé de la partie pour Vue : chrono, bonus du joueur, issue                                 |
| `loop.ts`                | le temps : le convertir en pas fixes ; appeler une fonction à chaque image                       |
| `keyboard.ts`            | les touches tenues et la frappe d'Espace, traduites en une commande                              |
| `components/`            | `MatchHud.vue`, le tableau de bord : le chrono et les trois valeurs du joueur                    |
| `views/`, `composables/` | l'écran du jeu (toile, tableau de bord, résultat) et son lien avec le jeu                        |

Une règle ESLint (`ollaga/pure-simulation`) interdit à `simulation/` d'importer Vue, Three.js ou
un fichier d'un autre dossier, et d'utiliser la page, l'horloge ou `Math.random`. Le hasard y
passe par une graine (`simulation/random.ts`), tirée hors de la simulation, dans `localGame.ts`.

Vue ne surveille jamais la partie, qui change 60 fois par seconde. Le jeu lui envoie un petit
résumé (`summary.ts`), et seulement quand une valeur affichée change.

## Je veux changer…

- **Ajouter un jeu** : créer son dossier dans `src/games/`, puis l'inscrire dans
  `src/games/index.ts`. L'accueil et le chargement à la demande suivent tout seuls.
- **L'accueil** : `src/common/views/HomeView.vue`.
- **Les couleurs du site** : `src/assets/base.css`.
- **La mise en ligne** : `.github/workflows/deploy.yml`.

Dans le jeu de bombes (`src/games/bombs/`) :

- **La vitesse, l'aide au virage, les tailles de grille** : `simulation/settings.ts`. Tous les
  réglages de jeu sont là, et nulle part ailleurs.
- **La mèche, la portée, le nombre de bombes au départ, la durée des flammes, la densité des
  blocs** : `simulation/settings.ts` aussi.
- **Les touches**, celle de la bombe comprise : `keyboard.ts`.
- **Les bonus** (la part de blocs qui en cachent, la répartition entre les trois sortes, le gain
  de vitesse, les maximums) : `simulation/settings.ts` encore.
- **La durée du chrono, le délai avant de conclure, la durée d'affichage du résultat** :
  `simulation/settings.ts` toujours.
- **Les couleurs et les tailles** (piliers, blocs, bombes, flammes, bonus, forme du joueur) : les
  constantes en tête de `rendering/gameScene.ts`.
- **Le tableau de bord** (ce qu'il affiche, son allure) : `components/MatchHud.vue` ; sa place
  sur l'écran : `views/BombsView.vue`.
- **Les textes du résultat** (« Victoire ! », « Match nul »…) : `views/BombsView.vue`.
- **La caméra** (inclinaison, champ de vision, marge autour du terrain) : `rendering/framing.ts`.
- **Ce que font les bots** : `simulation/bots.ts`. Son en-tête donne leurs décisions, dans
  l'ordre ; `decideBot` se lit comme cette liste.
- **La prudence des bots** (l'avance qu'ils veulent sur l'explosion pour oser poser une bombe) :
  `BOT_SAFETY_MARGIN`, dans `simulation/settings.ts`.
- **Le nombre de bots** : `botCount`, dans `localGame.ts`. C'est provisoire : la salle d'attente
  laissera l'hôte en décider.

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
- **Mèche** (`fuse`) : le temps entre la pose d'une bombe et son explosion (2,5 secondes), compté
  en pas.
- **Réaction en chaîne** : une bombe touchée par une flamme explose aussitôt, sans attendre la fin
  de sa mèche.
- **Zone de départ** (`spawn zone`) : le coin de départ d'un joueur et ses deux cases voisines.
  Aucun bloc n'y est posé : on peut ainsi poser sa première bombe et s'en abriter.
- **Graine** (`seed`) : le nombre de départ du tirage au sort. La même graine redonne le même
  terrain : une partie se désigne par ce nombre, et se rejoue.
- **Bonus** (`power-up`) : un objet caché sous un bloc, qu'on ramasse en marchant dessus. Il y en
  a trois sortes : une bombe de plus, une case de portée de plus, un peu plus de vitesse.
- **Tableau de bord** (_HUD_, « affichage tête haute ») : ce qui est écrit par-dessus l'image du
  jeu. Ici, le chrono et les trois valeurs du joueur.
- **Délai de conclusion** (`END_DELAY`) : la seconde qui s'écoule entre le moment où le sort de
  la partie est jeté (il reste un seul joueur en vie, ou plus aucun humain) et le résultat. Un
  survivant pris dans une explosion pendant ce délai ne gagne pas.
- **Entraînement** (`training`) : une partie à un seul joueur. Elle dure tant qu'il est en vie,
  et n'a pas de vainqueur.
- **Bot** : un adversaire joué par l'ordinateur. À chaque pas, une fonction regarde la partie et
  rend une commande, comme le ferait un clavier ; les règles ne font pas la différence.
- **Case dangereuse** : une case que l'explosion d'une bombe posée touchera, ou qui brûle déjà.
  Un bot ne compte pas le temps : pour lui, une case est dangereuse ou ne l'est pas.
- **Parcours en largeur** (_breadth-first search_) : la façon dont un bot trouve la case la plus
  proche qui l'intéresse. On visite les cases voisines du départ, puis leurs voisines, et ainsi
  de suite : la première case trouvée est forcément la plus proche.
- **Poste** (`spot`) : la case d'où un bot pose sa bombe, à côté d'un bloc.
- **Abri** (`shelter`) : une case sûre que l'explosion de sa propre bombe ne touchera pas. Un
  bot ne pose que s'il en a un, atteignable à temps.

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
| vide, mur, pilier, bloc (cassable)             | `EMPTY`, `WALL`, `PILLAR`, `BLOCK`    |
| case libre (où l'on peut marcher)              | `walkable`                            |
| couloir                                        | `corridor`                            |
| joueur                                         | `player`                              |
| place (le numéro d'un joueur dans la partie)   | `slot`                                |
| point de départ                                | `spawnPoint`                          |
| zone de départ                                 | `isInSpawnZone`                       |
| regard (la direction où le joueur est tourné)  | `facing`                              |
| haut, bas, gauche, droite                      | `'up'`, `'down'`, `'left'`, `'right'` |
| commande (ce qu'un joueur demande pour un pas) | `command`                             |
| déplacer                                       | `move`                                |
| aide au virage                                 | `CORNER_TOLERANCE`                    |
| bombe                                          | `bomb`                                |
| mèche                                          | `fuse`                                |
| poser (une bombe)                              | `place`                               |
| poseur (à qui est la bombe)                    | `owner`                               |
| nombre de bombes à la fois                     | `bombCapacity`                        |
| portée                                         | `range`                               |
| de départ (une valeur)                         | `STARTING_…`                          |
| explosion ; exploser                           | `blast` ; `explode`                   |
| flamme                                         | `flame`                               |
| pas restants (d'une flamme)                    | `ticksLeft`                           |
| en vie ; éliminer                              | `alive` ; `eliminate`                 |
| bonus                                          | `powerUp`                             |
| sorte (de bonus)                               | `kind`                                |
| caché ; cacher                                 | `hidden` ; `hide`                     |
| faire apparaître ; détruire ; ramasser         | `reveal` ; `destroy` ; `pickUp`       |
| vitesse (d'un joueur)                          | `speed`                               |
| gain ; maximum                                 | `SPEED_GAIN` ; `MAX_…`                |
| répartition, part                              | `share`                               |
| durée de la partie (le chrono)                 | `MATCH_DURATION`                      |
| secondes restantes                             | `secondsLeft`                         |
| fin de partie                                  | `ending`                              |
| délai avant de conclure                        | `END_DELAY`, `endsIn`                 |
| résultat (qui a gagné)                         | `result`                              |
| vainqueur                                      | `winner`                              |
| issue (le résultat vu par le joueur local)     | `outcome`                             |
| victoire, défaite, nul, entraînement           | `'win'`, `'loss'`, `'tie'`, …         |
| affichage du résultat                          | `RESULT_DISPLAY_…`                    |
| résumé (de la partie, pour Vue)                | `summary`                             |
| tableau de bord                                | `hud`                                 |
| joueur local                                   | `LOCAL_SLOT`                          |
| bot ; humain                                   | `bot` ; `human`                       |
| nombre de bots                                 | `botCount`                            |
| décider (ce qu'un bot demande)                 | `decideBot`                           |
| danger, dangereux ; sûr                        | `danger` ; `safe`                     |
| fuir ; creuser ; attendre                      | `flee` ; `dig` ; `wait`               |
| poste ; abri                                   | `spot` ; `shelter`                    |
| se caler (au centre de sa case)                | `settle`                              |
| parcours en largeur ; voisine                  | `search` ; `neighbor`                 |
| marge de sécurité (d'un bot)                   | `BOT_SAFETY_MARGIN`                   |
| hasard, tirage                                 | `random`                              |
| graine                                         | `seed`                                |
| densité (de blocs)                             | `density`                             |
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
| copies changeantes (d'une même forme)          | `createDynamicInstances`              |
| crochet de la console (outil de développement) | `hook`                                |
| relancer (la partie)                           | `restart`                             |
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
