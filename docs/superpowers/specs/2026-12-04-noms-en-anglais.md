# Noms en anglais : table de correspondance

**État : proposition, à valider par l'auteur.** Rien n'est renommé tant que cette table n'est
pas validée.

Demande de l'auteur (4 décembre 2026) : « mettre les constantes, fonctions, etc. en anglais »,
en gardant les commentaires en français.

Ce document dit, nom par nom, ce qui change. Le renommage ne modifie **aucun comportement** :
mêmes règles, mêmes écrans, mêmes 128 tests.

## 1. La règle

| Passe en anglais                                           | Reste en français                                      |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| fonctions, constantes, variables, paramètres               | commentaires                                           |
| types, interfaces, champs d'objets                         | titres des tests (`it('…')`, `describe('…')`)          |
| noms de fichiers et de dossiers                            | tout ce que voit un joueur : textes, adresse `#/bombes` |
| valeurs de données (`'haut'` → `'up'`)                     | messages d'erreur et textes de la console              |
| classes et variables CSS                                   | messages de commit, noms de branches, documents        |
| le crochet de la console (`window.__ollaga.jeu` → `.game`) | les anciens plans (ils racontent ce qui a été fait)    |

## 2. Le vocabulaire

C'est le cœur de la table : chaque mot français a **un seul** mot anglais, et inversement. Tous
les noms du code en découlent. Un commentaire qui dit « la partie » parle donc toujours de ce
que le code appelle `match`.

### Les mots du jeu

| Français                | Anglais           | Remarque                                                                                         |
| ----------------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| jeu                     | `game`            | Un titre du catalogue d'Ollaga (les bombes, plus tard la course).                                |
| partie                  | `match`           | Une partie d'un jeu. Faux ami : en anglais, _match_ ne veut pas dire « suite de manches ». Voir choix A. |
| état (de la partie)     | `state`           |                                                                                                  |
| pas (de simulation)     | `tick`            | Le mot consacré. On parle de _tick rate_ : 60 ticks par seconde. Voir choix B.                   |
| terrain                 | `arena`           | Voir choix C.                                                                                    |
| grille                  | `grid`            | Seulement pour les tailles proposées (`GRID_SIZES`).                                             |
| case                    | `tile`            | Le mot des jeux sur grille (_tile-based_). Voir choix C.                                         |
| vide / mur / pilier     | `empty` / `wall` / `pillar` |                                                                                        |
| libre (une case)        | `walkable`        | « Où l'on peut marcher » : le terme habituel.                                                    |
| couloir                 | `corridor`        |                                                                                                  |
| joueur                  | `player`          |                                                                                                  |
| place (dans la salle)   | `slot`            | La place 1 à 4 d'un joueur. Voir choix D.                                                        |
| départ (d'une place)    | `spawn point`     | L'endroit où un joueur apparaît.                                                                 |
| regard                  | `facing`          | La direction vers laquelle un personnage est tourné.                                             |
| commande                | `command`         | Ce qu'un joueur demande pour un tick.                                                            |
| déplacement / déplacer  | `movement` / `move` |                                                                                                |
| aide au virage          | `corner assist`   | Dans le code : `CORNER_TOLERANCE`.                                                               |
| avancer (la partie)     | `advance`         |                                                                                                  |
| réglages                | `settings`        |                                                                                                  |
| largeur / hauteur       | `width` / `height` |                                                                                                 |
| haut / bas / gauche / droite | `up` / `down` / `left` / `right` |                                                                              |
| bombe                   | `bomb`            |                                                                                                  |
| mèche                   | `fuse`            | Le délai avant l'explosion : `Bomb.fuse`, `FUSE_DURATION`, `FUSE_TICKS`.                         |
| poser (une bombe)       | `place`           | `placeBomb`.                                                                                     |
| poseur                  | `owner`           | Le joueur à qui est la bombe : `Bomb.owner`.                                                     |
| nombre de bombes à la fois | `bomb capacity` | `Player.bombCapacity`, `STARTING_BOMB_CAPACITY`.                                                |
| portée                  | `range`           | Le nombre de cases que l'explosion parcourt dans chaque direction.                               |
| de départ (une valeur)  | `starting`        | `STARTING_RANGE`. Ce n'est pas le départ d'une place (`spawn point`).                            |
| explosion / exploser    | `blast` / `explode` | `blast.ts`, `explodeBombs`.                                                                    |
| flamme                  | `flame`           |                                                                                                  |
| pas restants (d'une flamme, du chrono) | `ticks left` | `Flame.ticksLeft`, `ticksLeft(state)`.                                                     |
| bloc (cassable)         | `block`           | La case `BLOCK`.                                                                                 |
| densité (de blocs, de bonus) | `density`    | `BLOCK_DENSITY`, `POWER_UP_DENSITY`. Ce n'est pas la densité de pixels (`pixel ratio`).          |
| zone de départ          | `spawn zone`      | La case du départ et ses deux voisines : `isInSpawnZone`.                                        |
| éligible (une case)     | `eligible`        | Une case vide hors zone de départ : un bloc peut y être posé.                                    |
| en vie                  | `alive`           | `Player.alive`.                                                                                  |
| éliminer                | `eliminate`       | `eliminatePlayers`.                                                                              |
| hasard, tirage          | `random`          | `random.ts`, `createRandom`, `randomInt`.                                                        |
| graine (du hasard)      | `seed`            | Le nombre qui détermine tout le tirage.                                                          |
| chevaucher (une bombe)  | `overlap`         | Être à moins d'une case de son centre : elle ne bloque pas encore.                               |
| bonus                   | `power-up`        | `powerUps.ts`, `PowerUp`, `MatchState.powerUps`.                                                 |
| sorte (de bonus)        | `kind`            | `PowerUp.kind`, `PowerUpKind` : `'bomb'`, `'range'`, `'speed'`.                                  |
| caché / cacher          | `hidden` / `hide` | `MatchState.hiddenPowerUps`, `hidePowerUps`.                                                     |
| faire apparaître        | `reveal`          | `revealPowerUp`.                                                                                 |
| détruire                | `destroy`         | `destroyPowerUp` ; déjà `destroyed` pour les blocs.                                              |
| ramasser                | `pick up`         | `pickUpPowerUp`.                                                                                 |
| vitesse (d'un joueur)   | `speed`           | `Player.speed`, en cases par seconde.                                                            |
| gain (par bonus)        | `gain`            | `SPEED_GAIN`.                                                                                    |
| maximum                 | `max`             | `MAX_BOMB_CAPACITY`, `MAX_RANGE`, `MAX_SPEED`.                                                   |
| répartition, part       | `share`           | `POWER_UP_SHARES`.                                                                               |
| durée de la partie (le chrono) | `match duration` | `MATCH_DURATION`, `MATCH_TICKS`.                                                           |
| secondes restantes      | `seconds left`    | `MatchSummary.secondsLeft`.                                                                      |
| fin de partie           | `ending`          | `ending.ts`, `checkEnding`.                                                                      |
| délai avant de conclure | `end delay`       | `END_DELAY`, `END_DELAY_TICKS` ; dans l'état de la partie, `endsIn`.                             |
| résultat                | `result`          | Qui a gagné : un fait de la partie. `MatchResult`, `MatchState.result`.                          |
| vainqueur               | `winner`          | `MatchResult.winners`.                                                                           |
| victoire / défaite      | `win` / `loss`    | Valeurs d'`Outcome`.                                                                             |
| nul                     | `tie`             | Valeur d'`Outcome`. Pas `draw`, qui veut déjà dire « dessiner ».                                 |
| entraînement            | `training`        | Une partie à un seul joueur : `isTraining`, valeur d'`Outcome`.                                  |
| issue (pour le joueur local) | `outcome`    | Ce que le résultat veut dire pour celui qui regarde l'écran : `Outcome`, `MatchSummary.outcome`. |
| affichage du résultat   | `result display`  | `RESULT_DISPLAY_DURATION`, `RESULT_DISPLAY_TICKS`.                                               |
| résumé (pour Vue)       | `summary`         | Les quelques valeurs que Vue affiche : `summary.ts`, `MatchSummary`, `refreshSummary`.           |
| tableau de bord en jeu  | `HUD`             | `MatchHud.vue`, classes CSS `hud`, `hud__clock`, `hud__item`.                                    |
| joueur local            | `local`           | Le joueur de cet ordinateur : `LOCAL_SLOT`, déjà `localGame.ts`.                                 |
| nombre de joueurs       | `player count`    | Paramètre du crochet `restart(seed, playerCount)`.                                               |

De « bombe » à « graine » : les mots de l'étape 3 (bombes, explosions, blocs), confirmés dans
son plan. De « bonus » à « nombre de joueurs » : ceux de l'étape 4 (bonus, fin de partie, chrono),
confirmés dans le sien.

Dans le texte de débogage (`describeState`), chaque case est un signe : `.` vide, `#` pilier,
`+` bloc, `o` bombe, `*` flamme, et le chiffre de sa place pour un joueur en vie. Un bloc qui
cache un bonus porte la première lettre de sa sorte en majuscule (`B`, `R`, `S`) à la place du
`+` ; un bonus au sol, la même lettre en minuscule (`b`, `r`, `s`). Quand plusieurs choses sont
sur la même case, on voit dans l'ordre : le joueur, la bombe, la flamme, le bonus au sol, la case.

### Les mots de la technique

| Français               | Anglais          | Remarque                                                                                   |
| ---------------------- | ---------------- | ------------------------------------------------------------------------------------------ |
| pas fixe               | `fixed timestep` | Le nom de la technique. C'est ce mot qu'on trouve dans les articles sur le sujet.          |
| réserve (de temps)     | `accumulator`    | Le temps écoulé pas encore joué. Même remarque : c'est le terme des articles.              |
| image (de l'écran)     | `frame`          |                                                                                            |
| boucle                 | `loop`           | _Game loop_.                                                                               |
| clavier / touche       | `keyboard` / `key` |                                                                                          |
| tenue (une touche)     | `held`           |                                                                                            |
| rendu                  | `rendering`      | Le moteur de rendu : `renderer`.                                                           |
| scène                  | `scene`          |                                                                                            |
| toile                  | `canvas`         |                                                                                            |
| cadrage / cadrer       | `framing` / `frame` (verbe) | `frameArena`.                                                                   |
| champ (de vision)      | `FOV`            | _Field of view_, toujours abrégé ainsi.                                                    |
| inclinaison            | `tilt`           |                                                                                            |
| rapport (largeur/hauteur) | `aspect`      | _Aspect ratio_ ; c'est aussi le nom du champ dans Three.js.                                |
| densité (de pixels)    | `pixel ratio`    | Le nom que lui donnent le navigateur et Three.js.                                          |
| copies (d'une forme)   | `instances`      | Dessiner plusieurs copies en un seul ordre s'appelle l'_instancing_.                       |
| copies changeantes     | `dynamic instances` | Leur nombre et leur place changent d'une image à l'autre : `createDynamicInstances`.    |
| forme / matière        | `geometry` / `material` | Les noms de Three.js.                                                               |
| pion                   | `pawn`           | La figurine qui représente un joueur à l'écran.                                            |
| sol / dalle            | `floor` / `floor tile` |                                                                                      |
| casque / corps / visière | `helmet` / `body` / `visor` |                                                                               |
| à libérer / garder     | `disposables` / `track` | Les ressources de la carte graphique à rendre à l'arrêt.                            |
| avant (positions)      | `previous`       | Les positions au tick précédent, pour le lissage.                                          |
| crochet (de vérification) | `hook`        |                                                                                            |
| démarrer / arrêter     | `start` / `stop` |                                                                                            |
| relancer (la partie)   | `restart`        | `GameHook.restart`.                                                                        |
| créer / lire / dessiner | `create` / `read` / `draw` |                                                                                 |
| file d'attente / y mettre | `queue` / `enqueue` | Les bombes qui attendent d'exploser pendant un tick : `enqueueBombs`.                 |
| bot                       | `bot`               | Un faux joueur que l'hôte fait tourner : `Player.bot`, `decideBot`.                   |
| humain                    | `human`             | Un joueur qui n'est pas un bot : `hasLivingHuman`.                                    |
| décider                   | `decide`            |                                                                                       |
| remplir                   | `fill`              | `fillBotCommands`.                                                                    |
| ne rien demander          | `idle`              | La commande vide : `IDLE`.                                                            |
| danger / dangereux        | `danger` / `dangerous` | Une case qu'une bombe posée touchera, ou qui brûle.                                   |
| sûr                       | `safe`              |                                                                                       |
| fuir                      | `flee`              |                                                                                       |
| creuser                   | `dig`               | Aller au bloc et poser. Pas `advance`, qui fait avancer la partie d'un tick.          |
| poste                     | `spot`              | La case d'où le bot pose sa bombe.                                                    |
| abri                      | `shelter`           |                                                                                       |
| attendre                  | `wait`              |                                                                                       |
| se caler                  | `settle`            | Rejoindre le centre de sa case.                                                       |
| atteindre                 | `reach`             |                                                                                       |
| premier pas (d'un chemin) | `first move`        | Pas `step` ni `tick`.                                                                 |
| case d'une explosion      | `blast tile`        | `forEachBlastTile`.                                                                   |
| marge de sécurité         | `safety margin`     | `BOT_SAFETY_MARGIN`.                                                                  |
| mémoire de travail        | `workspace`         | Des tableaux réutilisés d'une décision à l'autre ; ce n'est pas de l'état.            |
| nombre de bots            | `bot count`         | `botCount`.                                                                           |
| parcours (en largeur)     | `search`            | _Breadth-first search_, le nom consacré : `searchFrom`, `Search`.                     |
| voisine (une case)        | `neighbor`          | `neighborOf`.                                                                         |
| fermée (une case)         | `closed`            | Une bombe l'occupe, ou elle brûle : on ne la traverse pas.                            |
| barrée (une case)         | `blocked`           | Ce qu'un parcours a interdiction de traverser, selon ce qu'il cherche.                |

### Les mots de l'application

| Français                | Anglais        | Remarque                                                                                  |
| ----------------------- | -------------- | ----------------------------------------------------------------------------------------- |
| adresse                 | `address`      | Pas `route` : il n'y a pas de routeur, et `useRoute` ferait croire à vue-router.          |
| accueil                 | `home`         |                                                                                           |
| vue                     | `view`         | Convention Vue : le mot à la fin (`HomeView`).                                            |
| carte (d'un jeu)        | `card`         |                                                                                           |
| message (plein écran)   | `screen message` |                                                                                         |
| chargement / charger    | `loading` / `load` |                                                                                       |
| état (d'un chargement)  | `status`       | L'anglais distingue `state` (la partie) et `status` (où en est une opération).            |
| prêt / introuvable / erreur | `ready` / `notFound` / `error` |                                                                       |
| affichage               | `display`      |                                                                                           |
| composant               | `component`    |                                                                                           |
| nom / titre / texte / lien / libellé | `name` / `title` / `text` / `link` / `label` |                                    |
| pied (de page)          | `footer`       |                                                                                           |
| fond / bordure / discret | `background` / `border` / `muted` | Variables CSS.                                                    |

## 3. Les choix à trancher

Pour chacun, ma recommandation est déjà appliquée dans la suite du document. Il suffit de me dire
ceux que tu veux autrement.

**A. « partie » → `match`, « jeu » → `game`.** Le français distingue les deux, les commentaires
aussi : je garde deux mots. L'autre possibilité est `game` pour les deux (`GameState` est très
répandu dans les tutoriels), au prix d'une ambiguïté : `GameDescription` décrirait un jeu du
catalogue et `GameState` une partie.

**B. « pas » → `tick`.** L'autre possibilité est `step`. Je recommande `tick` : c'est le mot du
jeu en réseau (le numéro de tick servira à synchroniser l'hôte et les invités), et `step` est
déjà pris par d'autres sens (une étape, un pas à pas).

**C. « terrain » → `arena`, « case » → `tile`.** Autres possibilités : `board` ou `grid` pour le
terrain, `cell` pour la case. `arena` et `tile` sont les mots du genre.

**D. « place » → `slot`.** Autre possibilité : `seat` (un siège). `slot` est le mot habituel
des salons de jeu (« 4 player slots »).

**E. Le dossier s'appelle `bombs`, l'adresse reste `#/bombes`.** L'adresse est vue par les
joueurs, donc en français ; le dossier est du code, donc en anglais. Conséquence : le dossier
d'un jeu ne porte plus forcément son identifiant. L'autre possibilité est de tout passer à
`bombs`, adresse comprise.

**F. Les classes et variables CSS passent aussi en anglais.** Sinon un gabarit mélangerait
`class="carte__nom"` et `{{ name }}`.

**G. Le texte de débogage suit.** `etat()` affiche aujourd'hui `pas 60` et
`joueur 1 : x=3.50 y=0.00 regard=droite`. Il affichera `tick 60` et
`player 1: x=3.50 y=0.00 facing=right`, puisqu'il recopie des noms de champs et des valeurs.

**H. Dans la spec, seuls les noms de dossiers cités changent** (section 7.3). Le reste de la
spec est du texte en français et ne bouge pas. Les deux anciens plans ne sont pas touchés.

## 4. Dossiers et fichiers

Les fichiers de test suivent le fichier qu'ils testent (`clavier.spec.ts` → `keyboard.spec.ts`).

| Aujourd'hui                                      | Demain                                         |
| ------------------------------------------------ | ---------------------------------------------- |
| `src/jeux/`                                      | `src/games/`                                   |
| `src/jeux/chargement.ts`                         | `src/games/loading.ts`                         |
| `src/jeux/bombes/`                               | `src/games/bombs/`                             |
| `…/bombes/boucle.ts`                             | `…/bombs/loop.ts`                              |
| `…/bombes/clavier.ts`                            | `…/bombs/keyboard.ts`                          |
| `…/bombes/jeuLocal.ts`                           | `…/bombs/localGame.ts`                         |
| `…/bombes/composables/useJeuBombes.ts`           | `…/bombs/composables/useBombsGame.ts`          |
| `…/bombes/views/VueBombes.vue`                   | `…/bombs/views/BombsView.vue`                  |
| `…/bombes/rendu/`                                | `…/bombs/rendering/`                           |
| `…/rendu/cadrage.ts`                             | `…/rendering/framing.ts`                       |
| `…/rendu/sceneJeu.ts`                            | `…/rendering/gameScene.ts`                     |
| `…/simulation/terrain.ts`                        | `…/simulation/arena.ts`                        |
| `…/simulation/deplacement.ts`                    | `…/simulation/movement.ts`                     |
| `…/simulation/partie.ts`                         | `…/simulation/match.ts`                        |
| `…/simulation/reglages.ts`                       | `…/simulation/settings.ts`                     |
| `src/common/adresse.ts`                          | `src/common/address.ts`                        |
| `src/common/composables/useAdresse.ts`           | `src/common/composables/useAddress.ts`         |
| `src/common/components/CarteJeu.vue`             | `src/common/components/GameCard.vue`           |
| `src/common/components/MessageEcran.vue`         | `src/common/components/ScreenMessage.vue`      |
| `src/common/views/VueAccueil.vue`                | `src/common/views/HomeView.vue`                |
| `src/common/views/VueJeu.vue`                    | `src/common/views/GameView.vue`                |

Déjà en anglais, donc inchangés : `main.ts`, `App.vue`, `index.ts`, `base.css`, et les dossiers
`common/`, `components/`, `composables/`, `views/`, `simulation/`, `assets/`, `__tests__/`.

## 5. Les noms, fichier par fichier

Ce sont les noms qu'on rencontre en lisant le code : ce qu'un fichier offre aux autres, ses
constantes, ses champs. Les noms internes à une fonction suivent le vocabulaire (section 7).

### `simulation/settings.ts` (les réglages)

| Aujourd'hui          | Demain                 |
| -------------------- | ---------------------- |
| `PAS_PAR_SECONDE`    | `TICKS_PER_SECOND`     |
| `DUREE_PAS`          | `TICK_DURATION`        |
| `PAS_MAX_PAR_IMAGE`  | `MAX_TICKS_PER_FRAME`  |
| `VITESSE_BASE`       | `BASE_SPEED`           |
| `TOLERANCE_VIRAGE`   | `CORNER_TOLERANCE`     |
| `TAILLES_GRILLE`     | `GRID_SIZES`           |
| `TailleGrille`       | `GridSize`             |
| `TAILLE_PAR_DEFAUT`  | `DEFAULT_GRID_SIZE`    |

### `simulation/arena.ts` (le terrain)

| Aujourd'hui                        | Demain                          |
| ---------------------------------- | ------------------------------- |
| `VIDE`, `MUR`, `PILIER`            | `EMPTY`, `WALL`, `PILLAR`       |
| `Case`                             | `Tile`                          |
| `Place`                            | `Slot`                          |
| `Position`                         | `Position` (inchangé)           |
| `Terrain`                          | `Arena`                         |
| champs `largeur`, `hauteur`, `cases` | `width`, `height`, `tiles`    |
| `creerTerrain`                     | `createArena`                   |
| `caseEn`                           | `tileAt`                        |
| `estLibre`                         | `isWalkable`                    |
| `departDeLaPlace`                  | `spawnPoint`                    |

### `simulation/movement.ts` (le déplacement)

| Aujourd'hui       | Demain                  |
| ----------------- | ----------------------- |
| `Direction`       | `Direction` (inchangé)  |
| `deplacer`        | `move`                  |
| `choisirCouloir`  | `chooseCorridor`        |
| `estLibreEn`      | `isWalkableAt`          |

### `simulation/match.ts` (la partie)

| Aujourd'hui                              | Demain                          |
| ---------------------------------------- | ------------------------------- |
| `Joueur`                                 | `Player`                        |
| champs `place`, `regard`                 | `slot`, `facing`                |
| `Commande`                               | `Command`                       |
| `EtatPartie`                             | `MatchState`                    |
| champs `pas`, `terrain`, `joueurs`       | `tick`, `arena`, `players`      |
| `creerPartie`                            | `createMatch`                   |
| options `largeur`, `hauteur`, `places`   | `width`, `height`, `slots`      |
| `avancer`                                | `advance`                       |
| `decrireEtat`                            | `describeState`                 |
| `DISTANCE_PAR_PAS`                       | `DISTANCE_PER_TICK`             |

### `rendering/framing.ts` (le cadrage)

| Aujourd'hui       | Demain            |
| ----------------- | ----------------- |
| `CHAMP_VERTICAL`  | `VERTICAL_FOV`    |
| `INCLINAISON`     | `TILT`            |
| `MARGE_CADRAGE`   | `FRAMING_MARGIN`  |
| `HAUTEUR_MUR`     | `WALL_HEIGHT`     |
| `cadrerTerrain`   | `frameArena`      |

### `rendering/gameScene.ts` (la scène)

| Aujourd'hui                                | Demain                                   |
| ------------------------------------------ | ---------------------------------------- |
| `SceneJeu`                                 | `GameScene`                              |
| méthodes `dessiner`, `arreter`             | `draw`, `stop`                           |
| `creerSceneJeu`                            | `createGameScene`                        |
| `DENSITE_MAX`                              | `MAX_PIXEL_RATIO`                        |
| `COULEUR_FOND`                             | `BACKGROUND_COLOR`                       |
| `COULEUR_SOL_CLAIR`, `COULEUR_SOL_FONCE`   | `FLOOR_COLOR_LIGHT`, `FLOOR_COLOR_DARK`  |
| `COULEUR_PILIER`, `COULEUR_MUR`            | `PILLAR_COLOR`, `WALL_COLOR`             |
| `HAUTEUR_PILIER`, `COTE_PILIER`            | `PILLAR_HEIGHT`, `PILLAR_SIDE`           |
| `COULEURS_CASQUES`                         | `HELMET_COLORS`                          |
| `COULEUR_CORPS`, `COULEUR_VISIERE`         | `BODY_COLOR`, `VISOR_COLOR`              |
| `RAYON_CORPS`, `HAUTEUR_CORPS`             | `BODY_RADIUS`, `BODY_HEIGHT`             |
| `RAYON_CASQUE`                             | `HELMET_RADIUS`                          |
| `ANGLE_DU_REGARD`                          | `FACING_ANGLE`                           |
| `compterScenes`                            | `countScenes`                            |
| `creerCopies`                              | `createInstances`                        |

### `loop.ts` (le temps du jeu)

| Aujourd'hui                     | Demain                        |
| ------------------------------- | ----------------------------- |
| `PasFixe`                       | `FixedTimestep`               |
| méthodes `ajouter`, `fraction`  | `add`, `fraction` (inchangé)  |
| `creerPasFixe`                  | `createFixedTimestep`         |
| `Boucle`                        | `Loop`                        |
| méthode `arreter`               | `stop`                        |
| `demarrerBoucle`                | `startLoop`                   |
| `MARGE_ARRONDI`                 | `ROUNDING_MARGIN`             |

### `keyboard.ts` (le clavier)

| Aujourd'hui                        | Demain                  |
| ---------------------------------- | ----------------------- |
| `Clavier`                          | `Keyboard`              |
| méthodes `lireCommande`, `arreter` | `readCommand`, `stop`   |
| `ecouterClavier`                   | `listenToKeyboard`      |
| `DIRECTION_DE_LA_TOUCHE`           | `DIRECTION_BY_KEY`      |

### `localGame.ts` (l'assemblage) et le crochet de la console

| Aujourd'hui                          | Demain                               |
| ------------------------------------ | ------------------------------------ |
| `JeuLocal`                           | `LocalGame`                          |
| méthode `arreter`                    | `stop`                               |
| `demarrerJeuLocal`                   | `startLocalGame`                     |
| `CrochetJeu`                         | `GameHook`                           |
| méthodes `etat`, `pause`, `avancer`  | `state`, `pause` (inchangé), `advance` |
| `window.__ollaga.jeu`                | `window.__ollaga.game`               |
| `window.__ollaga.scenesActives`      | `window.__ollaga.activeScenes`       |

Dans la console, `__ollaga.jeu.avancer(60, 'droite')` devient `__ollaga.game.advance(60, 'right')`.

### `composables/useBombsGame.ts` et `views/BombsView.vue`

| Aujourd'hui              | Demain                 |
| ------------------------ | ---------------------- |
| `useJeuBombes`           | `useBombsGame`         |
| valeur rendue `erreur`   | `error`                |
| `VueBombes`              | `BombsView`            |
| référence `toile`        | `canvas`               |

### `src/games/index.ts` et `loading.ts` (le catalogue des jeux)

| Aujourd'hui                              | Demain                                  |
| ---------------------------------------- | --------------------------------------- |
| `JEUX`                                   | `GAMES`                                 |
| `DescriptionJeu`                         | `GameDescription`                       |
| champs `id`, `nom`, `description`, `charger` | `id`, `name`, `description`, `load` |
| `chargerJeu`                             | `loadGame`                              |
| `ResultatChargement`                     | `LoadResult`                            |
| champs `etat`, `composant`               | `status`, `component`                   |

### `src/common/` (l'application)

| Aujourd'hui                                  | Demain                                   |
| -------------------------------------------- | ---------------------------------------- |
| `Adresse`                                    | `Address`                                |
| champs `page`, `jeu`                         | `page` (inchangé), `game`                |
| `ADRESSE_ACCUEIL`                            | `HOME_ADDRESS`                           |
| `lireAdresse`                                | `readAddress`                            |
| `adresseDuJeu`                               | `gameAddress`                            |
| `useAdresse`, valeur rendue `adresse`        | `useAddress`, `address`                  |
| `VueAccueil`                                 | `HomeView`                               |
| `VueJeu`, propriété `jeu`                    | `GameView`, `game`                       |
| dans `VueJeu` : `Affichage`, `retournerAccueil`, `rechargerPage` | `Display`, `goHome`, `reloadPage` |
| `CarteJeu`, propriétés `nom`, `description`, `lien` | `GameCard`, `name`, `description`, `link` |
| `MessageEcran`, propriétés `titre`, `texte`, `libelleAction` | `ScreenMessage`, `title`, `text`, `actionLabel` |
| événement `action` de `MessageEcran`         | `action` (inchangé)                      |

### Configuration

| Aujourd'hui                                   | Demain                                |
| --------------------------------------------- | ------------------------------------- |
| `__VERSION_APP__` (`vite.config.ts`, `env.d.ts`) | `__APP_VERSION__`                  |
| `paquet` (`vite.config.ts`)                   | `pkg`                                 |
| règle ESLint `ollaga/simulation-pure`         | `ollaga/pure-simulation`              |
| son champ d'application `src/jeux/*/simulation/**/*.ts` | `src/games/*/simulation/**/*.ts` |

### CSS

| Aujourd'hui                                              | Demain                                                     |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| `--fond`, `--fond-carte`                                 | `--background`, `--background-card`                        |
| `--texte`, `--texte-discret`, `--texte-sur-accent`       | `--text`, `--text-muted`, `--text-on-accent`               |
| `--bordure`, `--accent`                                  | `--border`, `--accent` (inchangé)                          |
| `.page`, `.pied`                                         | `.page` (inchangé), `.footer`                              |
| `.accueil`, `__entete`, `__titre`, `__sous-titre`, `__jeux` | `.home`, `__header`, `__title`, `__subtitle`, `__games` |
| `.carte`, `__nom`, `__description`, `__lien`             | `.card`, `__name`, `__description`, `__link`               |
| `.message`, `__titre`, `__texte`, `__bouton`             | `.message`, `__title`, `__text`, `__button`                |
| `.bombes`, `__toile`, `__retour`                         | `.bombs`, `__canvas`, `__back`                             |

## 6. Les valeurs de données

Ce sont des mots écrits entre guillemets dans le code, qui servent de valeurs.

| Aujourd'hui                                          | Demain                                         | Où                          |
| ---------------------------------------------------- | ---------------------------------------------- | --------------------------- |
| `'haut'`, `'bas'`, `'gauche'`, `'droite'`            | `'up'`, `'down'`, `'left'`, `'right'`          | les directions              |
| `petite`, `classique`, `grande`                      | `small`, `classic`, `large`                    | les tailles de grille       |
| `'accueil'`, `'jeu'`                                 | `'home'`, `'game'`                             | la page demandée par l'adresse |
| `'chargement'`, `'pret'`, `'introuvable'`, `'erreur'` | `'loading'`, `'ready'`, `'notFound'`, `'error'` | où en est un chargement    |

C'est le bon moment pour les changer : rien n'est encore enregistré dans le navigateur des
joueurs, et aucun message ne circule sur le réseau. Plus tard, ces valeurs voyageront entre
l'hôte et les invités, et les changer demandera plus de précautions.

## 7. Les noms internes

Les variables et paramètres à l'intérieur des fonctions, et les aides des tests, ne sont pas
listés un par un : ils suivent le vocabulaire de la section 2. Quelques exemples, dont ceux qui
ne se devinent pas :

| Aujourd'hui                              | Demain                                  | Où                    |
| ---------------------------------------- | --------------------------------------- | --------------------- |
| `enLong`, `enTravers`                    | `along`, `across`                       | le déplacement        |
| `sens`, `reste`, `ecart`, `devant`       | `sign`, `remaining`, `gap`, `ahead`     | le déplacement        |
| `reserve`                                | `accumulator`                           | le pas fixe           |
| `surImage`, `instantPrecedent`           | `onFrame`, `previousTime`               | la boucle             |
| `tenues`, `surToucheEnfoncee`, `toutRelacher` | `heldKeys`, `onKeyDown`, `releaseAll` | le clavier         |
| `avant`, `enPause`, `noterPositions`     | `previous`, `paused`, `savePositions`   | l'assemblage          |
| `rendu`, `toile`, `aLiberer`, `garder`   | `renderer`, `canvas`, `disposables`, `track` | la scène         |
| `dalles`, `pions`, `soleil`, `ajusterTaille` | `floorTiles`, `pawns`, `sun`, `resize` | la scène           |
| `affichage`, `derniereDemande`, `ecouteEnPlace` | `display`, `lastRequest`, `listening` | l'application      |
| `presser`, `relacher`, `passerImage`     | `press`, `release`, `nextFrame`         | les tests             |

## 8. Ce qui ne change pas

- Les commentaires, les titres des tests, les messages d'erreur (`Une grille a des dimensions
  impaires…`), les textes de la console et les messages de la règle ESLint : des phrases, en
  français. Une seule exception : quand un titre de test cite le nom d'une fonction ou une
  valeur du code, ce nom suit (`describe('readAddress')`, la phrase qui suit reste en français).
- Ce que voit un joueur : les textes des écrans, le nom et la description du jeu, l'identifiant
  `'bombes'` et l'adresse `#/bombes`.
- Les noms déjà identiques dans les deux langues ou imposés par un outil : `x`, `y`, `id`,
  `page`, `version`, `direction`, `position`, `distance`, `tolerance`, `horizontal`, `fraction`,
  `pause`, `camera`, `scene`, `description`, `action`, `options`.
- `Ollaga` et `window.__ollaga` : un nom propre.
- Le brouillon p2p (`public/spike-p2p/`) : un essai jetable, hors du jeu.
- Les deux plans déjà exécutés (`docs/superpowers/plans/`) : ils décrivent le code tel qu'il
  était.

## 9. Comment je m'y prendrai

Sur une branche à part (`noms-en-anglais`), par petites étapes. Après chacune, tout doit passer
comme avant : les 128 tests, la vérification des types, le lint, la construction du site.

1. **Dossiers et fichiers.** Déplacés avec `git mv`, pour que l'historique de chaque fichier
   suive. Les chemins d'import et le champ d'application de la règle ESLint sont mis à jour.
2. **La simulation** : terrain, déplacement, partie, réglages, et les valeurs des directions.
3. **L'affichage et l'assemblage** : scène, cadrage, boucle, clavier, jeu local, crochet.
4. **L'application** : adresse, catalogue des jeux, vues, composants, CSS.
5. **Les documents** : README (carte du projet, et un glossaire à deux colonnes
   français / anglais), `CLAUDE.md` (règle « identifiants en anglais, commentaires en
   français »), dossiers cités dans la spec, page d'explication.
6. **Contrôle final.**
   - Un relevé automatique de tous les noms du code, pour repérer un mot français oublié.
   - La règle ESLint de la simulation : prouvée encore active avec un fichier témoin, parce
     qu'un champ d'application mal renommé la désactiverait sans rien dire.
   - Un essai dans le navigateur : le terrain, le joueur qui bouge, le crochet de la console.

Le renommage se fait avec l'outil de renommage de TypeScript (le même que la touche F2 d'un
éditeur), déjà présent dans le projet, plutôt qu'un chercher-remplacer : chaque usage d'un nom
suit sa déclaration. Les gabarits Vue et le CSS, peu nombreux, sont repris à la main.

## 10. Les mots à venir (indicatif)

Pour les prochaines étapes. Chacun sera confirmé dans le plan de l'étape concernée. Ceux de
l'étape 3 (bombe, explosion, flamme, bloc, portée, graine) et de l'étape 4 (bonus, victoire,
défaite) l'ont été : ils sont passés en section 2. Ceux de l'étape 5 (les bots) n'étaient pas
prévus ici : ils ont été ajoutés directement en section 2.

| Français                | Anglais             |
| ----------------------- | ------------------- |
| salle / salon           | `room` / `lobby`    |
| hôte / invité           | `host` / `guest`    |
| réseau                  | `network`           |
| ambiance                | `theme`             |
| donjon                  | `dungeon`           |
| jeton                   | `token`             |
