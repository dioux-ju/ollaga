# Étape 3 — Bombes, explosions, blocs, élimination : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Mode d'exécution : le même qu'à l'étape 2, sauf avis contraire de l'auteur — dans la session, lentement, une tâche à la fois, avec explications (superpowers:executing-plans).

**Goal:** Dans `#/bombes`, Espace pose une bombe ; elle explose en croix au bout de 2,5 secondes, casse les blocs tirés au hasard qui remplissent le terrain, fait exploser les bombes qu'elle touche et élimine le joueur pris dans ses flammes.

**Architecture:** Les règles nouvelles vont dans `simulation/`, un fichier par idée : `bombs.ts` (poser, la mèche), `blast.ts` (l'explosion, les flammes, l'élimination), `random.ts` (le hasard à graine), et `arena.ts` gagne les blocs. `match.ts` déroule un pas dans un ordre fixe, écrit comme une table des matières. `movement.ts` apprend qu'une bombe ferme une case. Le rendu redessine blocs, bombes et flammes d'après l'état, sans rien décider. `keyboard.ts` retient la frappe d'Espace ; `localGame.ts` tire la graine et relance la partie.

**Tech Stack:** Vue 3.5, TypeScript, Vite 8, Vitest (jsdom), ESLint + oxlint + Prettier, Three.js 0.187. Aucune nouvelle dépendance.

**Spec:** `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md` (étape 3 de sa section 11 ; sections 5.1, 5.2, 5.3, 5.7, 6.5, 7.1, 7.2, 7.5, 9).

**Hors de cette étape :**
- les bonus, la fin de partie (vainqueur, nul, délai d'une seconde) et le chrono : étape 4. Ici, un joueur éliminé disparaît et la partie locale repart d'elle-même : c'est un branchement provisoire, pas une règle ;
- les autres joueurs à l'écran, les bots, le réseau, le salon, la touche Échap ;
- les explosions qui éclairent le décor et les modèles du donjon (étape 10), les sons (étape 11) : ici, des formes simples ;
- le choix de la taille de grille par l'hôte (la partie garde la taille par défaut) ;
- l'avis de joueur de l'auteur sur l'étape 2 (vitesse, aide au virage, caméra, hauteur des piliers, couleurs) : ce sont des constantes, réglables à tout moment ; elles sont rappelées dans l'essai final (tâche 11) ;
- toujours reportés de l'étape 1 : le passage sur un écran d'une autre densité sans changement de taille de fenêtre ; les deux tests jugés faibles.

## Ce que ce plan décide là où la spec se tait

Neuf choix de Claude. Valider le plan, c'est les valider ; chacun se change facilement tant que le code n'est pas écrit.

1. **« La case où l'on se trouve »** est la case où se trouve le centre du joueur (sa position arrondie). Elle sert à deux règles : la bombe se pose sur cette case, et une flamme n'élimine un joueur que si elle brûle sur cette case. Un joueur à cheval sur deux cases est donc épargné tant que son centre n'est pas dans la case en feu. C'est le réglage généreux du genre ; point de sensation à juger à l'essai.
2. **Bombe-obstacle.** Une bombe ne gêne pas un joueur qui la *chevauche* (qui est à moins d'une case de son centre) ; pour tous les autres, sa case est fermée comme un pilier. Le poseur chevauche sa bombe au moment de la pose : il en sort, et dès qu'il a atteint le centre d'une case voisine il ne peut plus revenir. Conséquence assumée : un autre joueur qui était à cheval sur la case au moment de la pose peut lui aussi la traverser. La règle ne demande rien à retenir dans l'état de la partie.
3. **La portée d'une bombe** est celle de son poseur au moment de la pose (cela comptera avec les bonus de l'étape 4).
4. **Une bombe n'arrête pas les flammes** : elles la traversent, et elle explose dans le même pas.
5. **Un bloc détruit disparaît tout de suite**, et sa case brûle 0,5 seconde comme les autres : on ne peut pas s'y engouffrer sans mourir. Un bloc arrête toutes les explosions du même pas : deux bombes qui explosent ensemble ne « percent » pas deux blocs à la suite.
6. **Le nombre de blocs est exact** : 75 % des cases éligibles, arrondi (76 sur la grille classique), réparties au hasard. Pas « chaque case a 75 % de chances », qui donnerait des terrains plus ou moins fournis selon la partie.
7. **Une pression d'Espace, une bombe.** Tenir Espace n'en pose pas d'autres. Une pression faite quand on ne peut pas poser est perdue.
8. **Relance provisoire.** Quand le joueur est éliminé, la partie locale repart seule après 1,5 seconde, sur un nouveau terrain. L'étape 4 remplacera cela par la vraie fin de partie.
9. **L'ordre des opérations dans un pas** (voir Global Constraints) : il fixe au pas près la durée de la mèche et des flammes.

## Vocabulaire

Confirmés depuis la section 10 de la table des noms, tels quels : bombe → `bomb` ; explosion → `blast` ; flamme → `flame` ; bloc (cassable) → `block` ; portée → `range` ; graine → `seed`.

Nouveaux mots de cette étape :

| Français | Anglais | Où |
|---|---|---|
| mèche | `fuse` | `Bomb.fuse`, `FUSE_DURATION`, `FUSE_TICKS` |
| poser (une bombe) | `place` | `placeBomb` |
| exploser | `explode` | `explodeBombs` |
| poseur (à qui est la bombe) | `owner` | `Bomb.owner` |
| nombre de bombes à la fois | `bomb capacity` | `Player.bombCapacity`, `STARTING_BOMB_CAPACITY` |
| de départ (une valeur) | `starting` | `STARTING_RANGE` |
| en vie | `alive` | `Player.alive` |
| éliminer | `eliminate` | `eliminatePlayers` |
| hasard, tirage | `random` | `random.ts`, `createRandom`, `randomInt` |
| densité (de blocs) | `density` | `BLOCK_DENSITY` |
| zone de départ | `spawn zone` | `isInSpawnZone` |
| pas restants (d'une flamme) | `ticks left` | `Flame.ticksLeft` |
| relancer (la partie) | `restart` | `GameHook.restart` |
| copies changeantes | `dynamic instances` | `createDynamicInstances` |

Texte de débogage (`describeState`) : `.` vide, `#` pilier, `+` bloc, `o` bombe, `*` flamme, le chiffre de sa place pour un joueur en vie. Quand plusieurs choses sont sur la même case : joueur, puis bombe, puis flamme, puis la case.

## Global Constraints

- Aucune dépendance ajoutée. Tout paquet nouveau serait montré à l'auteur **avant** `npm install`.
- `simulation/` reste du TypeScript pur : ni Vue, ni Three.js, ni page, ni horloge, ni `Math.random` (règle ESLint `ollaga/pure-simulation`). Le hasard passe par `createRandom(seed)` ; la graine est tirée hors de la simulation, dans `localGame.ts`.
- L'état de la partie reste fait d'objets simples, convertibles en JSON tels quels, et **n'est jamais réactif**. Les bombes et les flammes sont deux tableaux d'objets simples.
- Repère inchangé : positions en cases, centres aux coordonnées entières, `x` vers la droite, `y` vers le bas. La case d'un joueur est `(Math.round(x), Math.round(y))`.
- Valeurs de la spec, recopiées : mèche 2,5 secondes ; flammes 0,5 seconde ; 1 bombe à la fois et portée de 2 cases au départ ; blocs sur 75 % des cases libres, hors zones de départ ; une zone de départ est la case du départ et ses deux voisines ; 60 pas par seconde, donc une mèche de 150 pas et des flammes de 30 pas ; poser une bombe : Espace.
- **Un pas se joue toujours dans cet ordre** : (1) les flammes vieillissent, celles qui sont finies s'éteignent ; (2) les mèches raccourcissent ; (3) chaque joueur en vie se tourne, se déplace, puis pose sa bombe s'il l'a demandé ; (4) les bombes arrivées au bout explosent, en chaîne ; (5) les joueurs dont la case brûle sont éliminés ; (6) le compteur de pas avance. Conséquences vérifiées par les tests : une bombe posée au pas T explose au pas T + 150 ; une flamme née au pas T est mortelle des pas T à T + 29.
- Tous les réglages de jeu vivent dans `simulation/settings.ts`. Les durées s'y écrivent en secondes ; leur conversion en pas est calculée juste à côté.
- Passages critiques (un pas, une image) : aucune allocation quand il ne se passe rien — sans bombe due, `explodeBombs` rend la main tout de suite ; le dessin réutilise ses objets.
- Rendu : formes simples, pièces répétées en `InstancedMesh`, aucune ombre calculée, objets Three.js jamais réactifs. Sol, pilier, bloc, bombe, flamme et joueur se distinguent d'un coup d'œil.
- Identifiants en anglais, pris dans la table des noms ou dans la section Vocabulaire ci-dessus ; commentaires, titres de tests, textes affichés et messages d'erreur en français. En-tête de rôle sur chaque fichier, JSDoc sur les exports.
- Tests à côté du code (`__tests__/*.spec.ts`). Chaque test est écrit et **vu échouer** avant le code qui le fait passer.
- Dépôt public : aucun secret, aucune donnée personnelle.
- Travail sur la branche `etape-03-bombes`. `git status` avant chaque commit. Un commit par tâche, **avec l'accord de l'auteur** ; message en français terminé par `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. Aucun `git push` sans son accord explicite.
- Après chaque tâche : explication dans la conversation (ce qui a été écrit, fichier par fichier, par où lire, la notion de jeu vidéo du jour), mise à jour de la page d'explication privée (hors dépôt), puis arrêt. Chaque tâche se termine par « À essayer toi-même ».

## Review Focus

Cas que la spec implique et qui ont le plus de chances de gêner un joueur :

1. **Frappe très brève d'Espace, ou Espace tenue** → la bombe est posée même si la touche est déjà relâchée quand le pas suivant lit le clavier ; tenir la touche n'en pose pas une rafale ; une touche de direction ne reste pas « collée » après un menu contextuel. *(tests en tâche 1 ; frappe réelle en tâche 2)*
2. **Le poseur à cheval sur deux cases, qui fait demi-tour, ou qui tourne vers une bombe** → il n'est jamais coincé dans sa bombe, ne la retraverse jamais une fois sorti, et l'aide au virage ne le fait pas glisser vers un couloir fermé. *(tests en tâche 4 : sept cas et une promenade de 2000 pas)*
3. **Plusieurs explosions dans le même pas** (chaîne, deux bombes face à face, bombe posée dans une flamme, deux bombes autour d'un bloc) → chaque bombe explose une seule fois, rien ne boucle, un bloc arrête toutes les explosions du pas. *(tests en tâches 5 et 7)*
4. **Un tirage de blocs qui enferme un joueur, ou qui change d'une fois sur l'autre** → les quatre zones de départ sont libres pour toutes les graines essayées et les trois tailles ; depuis chaque coin on peut poser une première bombe et s'abriter ; même graine, même terrain. *(tests en tâches 9 et 10)*
5. **Autour de l'élimination** → un joueur éliminé ne bouge plus et ne pose plus, ses bombes explosent quand même ; une flamme qui vient de s'éteindre ne tue plus ; la partie relancée ne garde rien de l'ancienne (bombes, flammes, position lissée). *(tests en tâche 8)*

## Fichiers

Tout est sous `src/games/bombs/`, sauf mention contraire.

| Fichier | Rôle |
|---|---|
| `simulation/settings.ts` | *(modifié)* bombes au départ, portée, mèche, durée des flammes, densité de blocs |
| `simulation/bombs.ts` | **nouveau** — une bombe : la poser selon la règle, raccourcir sa mèche |
| `simulation/blast.ts` | **nouveau** — l'explosion : la croix de flammes, les blocs détruits, la réaction en chaîne, l'élimination |
| `simulation/random.ts` | **nouveau** — le hasard à graine |
| `simulation/arena.ts` | *(modifié)* la case `BLOCK`, les zones de départ, le tirage des blocs |
| `simulation/movement.ts` | *(modifié)* une bombe ferme sa case à qui ne la chevauche pas |
| `simulation/match.ts` | *(modifié)* bombes, flammes, graine et joueurs en vie dans l'état ; l'ordre d'un pas ; le texte de débogage |
| `keyboard.ts` | *(modifié)* Espace retenue jusqu'à la lecture ; touches relâchées d'office au menu contextuel et à la touche Cmd |
| `rendering/instances.ts` | **nouveau** — poser des copies d'une forme sur des cases, fixes ou changeantes |
| `rendering/gameScene.ts` | *(modifié)* dessine les blocs, les bombes et les flammes ; cache un joueur éliminé |
| `localGame.ts` | *(modifié)* tire la graine, relance la partie, crochet `advance(…, bomb)` et `restart(seed)` |
| `eslint.config.ts`, `package.json`, `README.md`, `CLAUDE.md`, les deux specs (racine et `docs/`) | message de la règle sur le hasard ; version 0.3.0 ; carte du projet ; vocabulaire et précisions de règles |

`match.ts` importe `bombs.ts` et `blast.ts`, qui lui empruntent les types `MatchState` et `Player` : ces deux-là s'écrivent `import type`, effacés à la compilation.

`gameScene.ts` passera d'environ 340 à 420 lignes. Je ne le découpe pas davantage dans cette étape ; on en reparle à la relecture s'il devient pénible à lire.

---

### Task 1 : Le clavier — Espace retenue, touches qui restent collées

**Files:**
- Modify: `docs/superpowers/specs/2026-12-04-noms-en-anglais.md`, `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md`
- Modify: `src/games/bombs/keyboard.ts`, `src/games/bombs/simulation/match.ts` (le type `Command`), `src/games/bombs/localGame.ts` (le crochet fabrique une commande complète)
- Test: `src/games/bombs/__tests__/keyboard.spec.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`

**Interfaces:**
- Produces:

```ts
// simulation/match.ts
/** Ce qu'un joueur demande pour un pas. */
export interface Command {
  direction: Direction | null
  /** Vrai s'il demande à poser une bombe pendant ce pas. */
  bomb: boolean
}

// keyboard.ts — même forme qu'avant
readCommand(): Command
```

**Ce que fait le clavier, en plus :**
- Espace (`code` `Space`), sans Ctrl, Alt ni Meta : son effet par défaut est annulé, répétitions comprises ; une vraie pression (`repeat` faux) lève un drapeau « bombe demandée » ;
- `readCommand()` rend `bomb: true` si le drapeau est levé, puis le baisse : la demande est servie une seule fois, au premier pas qui lit le clavier, même si la touche est déjà relâchée ;
- sont traités comme la perte de focus (tout est relâché, drapeau baissé) : l'ouverture d'un menu contextuel (événement `contextmenu` sur la fenêtre) et l'appui sur la touche Meta (`key` `Meta` : Cmd sur Mac, Windows sur PC). Dans ces deux cas le navigateur n'envoie pas le relâchement des autres touches à la page. Défaut signalé par le relecteur de l'étape 2, jamais reproduit : l'auteur fait l'essai avant le correctif (voir en bas de tâche).

`advance` ignore encore `bomb` : la règle de pose arrive à la tâche 2.

- [ ] **Step 1 : Les documents d'abord.** Table des noms : reporter la section Vocabulaire de ce plan dans sa section 2 (« Les mots du jeu »), et retirer de sa section 10 les six mots confirmés. Spec du jeu : reporter les décisions 1 à 7 de ce plan, marquées **[Claude]**, dans les sections 5.1 (nombre exact de blocs), 5.3 (les cinq précisions sur les bombes) et 6.5 (une pression, une bombe), et les ajouter à la liste de la section 12.

- [ ] **Step 2 : Écrire les tests du clavier.** Les attentes existantes `toEqual({ direction: … })` reçoivent `bomb: false`. Nouveaux tests :

```ts
it("retient une frappe brève d'Espace jusqu'à la prochaine lecture", () => {
  press('Space')
  release('Space')
  expect(keyboard.readCommand()).toEqual({ direction: null, bomb: true })
})
it("ne sert la demande de bombe qu'une fois, même si Espace reste tenue", () => {
  press('Space')
  expect(keyboard.readCommand().bomb).toBe(true)
  press('Space', { repeat: true })
  expect(keyboard.readCommand().bomb).toBe(false)
})
it('accepte une nouvelle pression après le relâchement', () => {
  press('Space')
  keyboard.readCommand()
  release('Space')
  press('Space')
  expect(keyboard.readCommand().bomb).toBe(true)
})
it("garde la direction tenue pendant qu'on pose", () => {
  press('ArrowRight')
  press('Space')
  expect(keyboard.readCommand()).toEqual({ direction: 'right', bomb: true })
})
it("empêche Espace de faire autre chose, sauf dans un raccourci du navigateur", () => {
  expect(press('Space').defaultPrevented).toBe(true)
  expect(press('Space', { repeat: true }).defaultPrevented).toBe(true)
  keyboard.readCommand()
  expect(press('Space', { ctrlKey: true }).defaultPrevented).toBe(false)
  expect(keyboard.readCommand().bomb).toBe(false)
})
it('oublie la demande de bombe quand la fenêtre perd le focus', () => {
  press('Space')
  window.dispatchEvent(new Event('blur'))
  expect(keyboard.readCommand().bomb).toBe(false)
})
it("relâche tout quand un menu contextuel s'ouvre", () => {
  press('ArrowRight')
  window.dispatchEvent(new MouseEvent('contextmenu'))
  expect(keyboard.readCommand().direction).toBeNull()
})
it('relâche tout quand la touche Cmd (Meta) est enfoncée', () => {
  press('ArrowRight')
  press('MetaLeft', { key: 'Meta', metaKey: true })
  expect(keyboard.readCommand().direction).toBeNull()
})
```

Le test existant « retire à l'arrêt tous les écouteurs » couvre d'office le nouvel écouteur `contextmenu`.

- [ ] **Step 3 : Les voir échouer** — Run : `npx vitest run src/games/bombs/__tests__/keyboard.spec.ts` — Expected : FAIL sur les huit nouveaux tests et sur les attentes qui ont reçu `bomb: false`.

- [ ] **Step 4 : Compléter `Command` et `keyboard.ts`.** Dans `match.spec.ts`, les commandes écrites à la main reçoivent `bomb: false` ; dans `localGame.ts`, le crochet aussi.

- [ ] **Step 5 : Les voir passer** — même commande — Expected : PASS (8 nouveaux tests).

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Clavier : Espace retenue jusqu'au prochain pas, touches relâchées au menu contextuel`

**À essayer toi-même.** *Avant* le correctif (dès maintenant, sur le site en ligne) : tiens →, fais un clic droit sur le jeu, relâche →, ferme le menu avec Échap. Si le joueur continue de courir tout seul, le défaut est confirmé chez toi. *Après* : même geste, il s'arrête à l'ouverture du menu. Rien d'autre ne change à l'écran : Espace est lue, mais ne pose encore rien.

**Notion à expliquer :** une touche « tenue » (un état, qu'on lit quand on veut) et une touche « frappée » (un événement, qu'il faut retenir jusqu'à ce que quelqu'un le lise).

---

### Task 2 : Poser une bombe — la règle et la mèche

**Files:**
- Create: `src/games/bombs/simulation/bombs.ts`
- Modify: `src/games/bombs/simulation/settings.ts`, `src/games/bombs/simulation/match.ts`, `src/games/bombs/localGame.ts` (crochet)
- Test: `src/games/bombs/simulation/__tests__/bombs.spec.ts`, `src/games/bombs/simulation/__tests__/helpers.ts` (aides partagées par les tests de la simulation), `src/games/bombs/simulation/__tests__/match.spec.ts`, `src/games/bombs/__tests__/localGame.spec.ts`

**Interfaces:**
- Consumes: `Command.bomb` (tâche 1).
- Produces:

```ts
// settings.ts
export const STARTING_BOMB_CAPACITY = 1 // bombes posées en même temps, au départ
export const STARTING_RANGE = 2 // cases, dans chaque direction
export const FUSE_DURATION = 2.5 // secondes entre la pose et l'explosion
export const FUSE_TICKS = Math.round(FUSE_DURATION * TICKS_PER_SECOND) // 150

// bombs.ts
export interface Bomb {
  /** Sa case (coordonnées entières). */
  x: number
  y: number
  /** La place du joueur qui l'a posée. */
  owner: Slot
  /** Portée de son explosion, en cases : celle du poseur au moment de la pose. */
  range: number
  /** Pas restants avant l'explosion. */
  fuse: number
}
/** La bombe posée sur la case (x, y), s'il y en a une. */
export function bombAt(bombs: ReadonlyArray<Bomb>, x: number, y: number): Bomb | undefined
/** Pose une bombe sous le joueur si la règle le permet. Rend vrai si elle est posée. */
export function placeBomb(state: MatchState, player: Player): boolean
/** Raccourcit d'un pas la mèche de chaque bombe. */
export function burnFuses(bombs: ReadonlyArray<Bomb>): void

// match.ts
export interface Player { /* … */ bombCapacity: number; range: number }
export interface MatchState { /* … */ bombs: Bomb[] }

// localGame.ts
/** Joue `ticks` pas, cette direction tenue ; avec `bomb`, une bombe est demandée au premier. */
advance(ticks: number, direction?: Direction | null, bomb?: boolean): void
```

**La règle de pose** (spec 5.3) : la bombe va sur la case du joueur ; refusée s'il y a déjà une bombe sur cette case, ou si le joueur a déjà `bombCapacity` bombes à lui sur le terrain (on les compte dans `state.bombs`, sans compteur à tenir à jour).

**Un pas, à cette tâche :** les mèches raccourcissent ; chaque joueur se tourne, se déplace, puis pose ; les bombes dont la mèche est à 0 sont retirées (provisoire : l'explosion les remplace à la tâche 5) ; le compteur avance.

**`describeState` :** `o` sur la case d'une bombe ; après les lignes des joueurs, une ligne par bombe, `bomb 1: x=0 y=0 range=2 fuse=150` (le chiffre est la place du poseur).

- [ ] **Step 1 : Écrire les tests.** Deux aides vont dans `helpers.ts`, parce que les tâches 5, 8 et 10 s'en servent aussi :

```ts
/** Le premier joueur de la partie. */
export function firstPlayer(state: MatchState): Player {
  const player = state.players[0]
  if (!player) throw new Error('pas de joueur')
  return player
}
/** Joue `ticks` pas avec cette commande pour le premier joueur ; la bombe n'est demandée qu'au premier pas. */
export function play(state: MatchState, ticks: number, direction: Direction | null = null, bomb = false): void {
  for (let i = 0; i < ticks; i++) advance(state, [{ direction, bomb: bomb && i === 0 }])
}
```

Dans `bombs.spec.ts` :

```ts
const open = (slots: Slot[] = [1]): MatchState => createMatch({ width: 5, height: 5, slots })

describe('placeBomb', () => {
  it('pose la bombe sur la case du joueur, avec sa portée et une mèche entière', () => {
    const state = open()
    expect(placeBomb(state, firstPlayer(state))).toBe(true)
    expect(state.bombs).toEqual([{ x: 0, y: 0, owner: 1, range: STARTING_RANGE, fuse: FUSE_TICKS }])
    expect(bombAt(state.bombs, 0, 0)).toBe(state.bombs[0])
    expect(bombAt(state.bombs, 1, 0)).toBeUndefined()
  })
  it('à cheval sur deux cases, choisit celle où se trouve le centre du joueur', () => {
    for (const [x, tile] of [[0.4, 0], [0.6, 1]] as const) {
      const state = open()
      firstPlayer(state).x = x
      placeBomb(state, firstPlayer(state))
      expect(state.bombs[0]).toMatchObject({ x: tile, y: 0 })
    }
  })
  it('refuse une deuxième bombe sur la même case', () => {
    const state = open()
    firstPlayer(state).bombCapacity = 2
    placeBomb(state, firstPlayer(state))
    expect(placeBomb(state, firstPlayer(state))).toBe(false)
    expect(state.bombs).toHaveLength(1)
  })
  it('refuse quand le joueur a déjà posé toutes ses bombes', () => {
    const state = open()
    placeBomb(state, firstPlayer(state))
    firstPlayer(state).x = 2
    expect(placeBomb(state, firstPlayer(state))).toBe(false)
    expect(state.bombs).toHaveLength(1)
  })
  it('compte les bombes de chacun séparément', () => {
    const state = open([1, 2])
    for (const player of state.players) expect(placeBomb(state, player)).toBe(true)
    expect(state.bombs.map((bomb) => bomb.owner)).toEqual([1, 2])
  })
  it("garde la portée qu'avait le joueur au moment de la pose", () => {
    const state = open()
    firstPlayer(state).range = 4
    placeBomb(state, firstPlayer(state))
    firstPlayer(state).range = 2
    expect(state.bombs[0]?.range).toBe(4)
  })
})

describe('la mèche', () => {
  it("raccourcit d'un pas à chaque pas", () => {
    const bombs: Bomb[] = [{ x: 0, y: 0, owner: 1, range: 2, fuse: 10 }]
    burnFuses(bombs)
    expect(bombs[0]?.fuse).toBe(9)
  })
  it('une bombe posée reste 150 pas, puis disparaît', () => {
    const state = open()
    play(state, 1, null, true) // pas 1 : posée
    expect(state.bombs[0]?.fuse).toBe(150)
    play(state, 149) // pas 150 : toujours là
    expect(state.bombs[0]?.fuse).toBe(1)
    play(state, 1) // pas 151 : 150 pas après la pose
    expect(state.bombs).toEqual([])
  })
  it('le joueur peut en reposer une dès que la sienne a disparu', () => {
    const state = open()
    play(state, 1, null, true)
    play(state, 60, 'right') // il s'éloigne : à partir de la tâche 8, rester sur sa bombe l'éliminerait
    play(state, 90) // pas 151 : la première bombe n'est plus là
    play(state, 1, null, true)
    expect(state.bombs).toHaveLength(1)
  })
})
```

Dans `match.spec.ts` : `createMatch` attend désormais `bombCapacity: 1, range: 2` sur chaque joueur et `bombs: []` dans l'état ; les deux tests qui comparaient un joueur entier avec `toEqual` passent à `toMatchObject` (un joueur gagnera encore un champ à la tâche 8) ; et un test de plus :

```ts
it('dessine une bombe et la décrit', () => {
  const state = createMatch({ width: 5, height: 5, slots: [1] })
  advance(state, [{ direction: null, bomb: true }])
  for (let i = 0; i < 20; i++) advance(state, [{ direction: 'right', bomb: false }])
  expect(describeState(state)).toBe(
    ['tick 21', 'o1...', '.#.#.', '.....', '.#.#.', '.....',
     'player 1: x=1.17 y=0.00 facing=right', 'bomb 1: x=0 y=0 range=2 fuse=130'].join('\n'),
  )
})
```

Dans `localGame.spec.ts` :

```ts
it("une frappe brève d'Espace pose une bombe sous le joueur", () => {
  game = startLocalGame(canvas)
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })) // relâchée avant le premier pas
  nextFrame(1000)
  nextFrame(1040) // deux pas
  const [state] = draw.mock.lastCall ?? []
  expect(state?.bombs).toHaveLength(1)
  expect(state?.bombs[0]).toMatchObject({ x: 0, y: 0, owner: 1 })
})
it("le crochet demande une bombe au premier pas de l'avance", () => {
  game = startLocalGame(canvas)
  window.__ollaga?.game?.advance(3, null, true)
  expect(window.__ollaga?.game?.state()).toContain('bomb 1: x=0 y=0 range=2 fuse=148')
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs` — Expected : FAIL, module `../bombs` introuvable, et les attentes nouvelles de `match.spec.ts` et `localGame.spec.ts`.
- [ ] **Step 3 : Écrire `bombs.ts` ; compléter `settings.ts`, `match.ts` et le crochet.**
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (12 nouveaux tests).
- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `Poser une bombe : la règle de pose et la mèche`

**À essayer toi-même.** Rien à l'écran encore, mais la bombe existe. En jeu, appuie sur Espace puis tape dans la console `console.log(__ollaga.game.state())` : un `o` sous le joueur dans la grille, et une ligne `bomb 1: …` dont `fuse` baisse d'un appel à l'autre ; 2,5 secondes plus tard elle n'y est plus. Pour lire la règle comme une liste : `npx vitest run src/games/bombs/simulation/__tests__/bombs.spec.ts --reporter=verbose`.

**Notion à expliquer :** le temps du jeu compté en pas (une mèche de 150 pas, pas un minuteur de 2,5 secondes), et pourquoi l'ordre des opérations dans un pas se décide une fois pour toutes.

---

### Task 3 : La bombe à l'écran

**Files:**
- Create: `src/games/bombs/rendering/instances.ts`
- Modify: `src/games/bombs/rendering/gameScene.ts`
- Test: `src/games/bombs/rendering/__tests__/instances.spec.ts`

**Interfaces:**
- Consumes: `MatchState.bombs`, `Bomb` (tâche 2).
- Produces:

```ts
// rendering/instances.ts
/** Pose la même forme sur plusieurs cases, une fois pour toutes (sol, piliers, mur). */
export function createInstances(geometry: BufferGeometry, material: Material, tiles: ReadonlyArray<Position>): InstancedMesh
/** Prépare des copies dont le nombre et la place changent en cours de partie. Aucune n'est affichée au départ. */
export function createDynamicInstances(geometry: BufferGeometry, material: Material, capacity: number): InstancedMesh
/**
 * Replace les copies sur ces cases et n'affiche que celles-là.
 * @param scaleOf la taille de chaque copie (1 : sa taille normale) ; par défaut, 1 pour toutes
 */
export function placeInstances<Item extends Position>(
  instances: InstancedMesh,
  items: ReadonlyArray<Item>,
  scaleOf?: (item: Item) => number,
): void
```

`createInstances` existe déjà dans `gameScene.ts` : elle déménage telle quelle. `createDynamicInstances` met `count` à 0, déclare ses positions comme changeantes (`DynamicDrawUsage`) et coupe le tri de visibilité (`frustumCulled = false`) : Three.js calcule une seule fois la zone qu'occupent les copies, et finirait par ne plus dessiner celles qui ont bougé ; ici la caméra voit toujours tout le terrain. `placeInstances` réutilise une seule matrice, ne garde que ce qui tient dans la capacité, et signale le changement à la carte graphique (`instanceMatrix.needsUpdate`).

**Dans la scène :** les bombes sont des sphères sombres posées sur le sol (`BOMB_COLOR`, `BOMB_RADIUS` = 0,3 case), en copies changeantes de capacité `width × height` (il ne peut pas y avoir plus de bombes que de cases). Chaque bombe « bat » : sa taille oscille de ± `BOMB_PULSE` (0,08) sur une période de `BOMB_PULSE_TICKS` (24 pas), calculée à partir de `bomb.fuse`. Le dessin ne lit que l'état, jamais une horloge. `draw` replace les bombes à chaque image. Les constantes sont en tête de fichier, à régler à l'œil.

- [ ] **Step 1 : Écrire les tests** de `instances.spec.ts` (une forme et une matière quelconques, `instances = createDynamicInstances(geometry, material, 4)` avant chaque test) :

```ts
it("n'affiche aucune copie au départ", () => {
  expect(instances.count).toBe(0)
})
it('pose une copie par case, au bon endroit', () => {
  placeInstances(instances, [{ x: 2, y: 3 }, { x: 4, y: 0 }])
  expect(instances.count).toBe(2)
  const matrix = new Matrix4()
  instances.getMatrixAt(0, matrix)
  expect(new Vector3().setFromMatrixPosition(matrix)).toEqual(new Vector3(2, 0, 3))
})
it('donne à chaque copie la taille demandée', () => {
  placeInstances(instances, [{ x: 1, y: 1 }], () => 0.5)
  const matrix = new Matrix4()
  instances.getMatrixAt(0, matrix)
  expect(matrix.getMaxScaleOnAxis()).toBeCloseTo(0.5, 6)
})
it('retire les copies en trop quand la liste raccourcit', () => {
  placeInstances(instances, [{ x: 0, y: 0 }, { x: 1, y: 0 }])
  placeInstances(instances, [])
  expect(instances.count).toBe(0)
})
it('ignore ce qui dépasse sa capacité', () => {
  placeInstances(instances, Array.from({ length: 6 }, (_, x) => ({ x, y: 0 })))
  expect(instances.count).toBe(4)
})
it("n'est jamais écartée de l'image par le tri de visibilité", () => {
  expect(instances.frustumCulled).toBe(false)
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/rendering` — Expected : FAIL, module `../instances` introuvable.
- [ ] **Step 3 : Écrire `instances.ts`** (en y déplaçant `createInstances`), **puis dessiner les bombes dans `gameScene.ts`.**
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (6 nouveaux tests).

- [ ] **Step 5 : Vérifier dans le navigateur.** Avec `ollaga-dev`, sur `#/bombes`, onglet au premier plan :
  - `g = __ollaga.game; g.pause(true); g.advance(1, null, true)` → capture : une sphère sombre sous le joueur ; `g.advance(20, 'right')` → la bombe reste seule sur la case du coin ; `g.advance(130)` → `g.state()` ne cite plus de bombe, capture : plus de sphère ;
  - en temps réel : un `keydown` `Space` envoyé par script → la bombe apparaît, bat, disparaît après 2,5 secondes environ ; console sans erreur ;
  - sorties : 5 allers-retours `#/` ↔ `#/bombes` → `__ollaga.activeScenes` vaut 0 sur l'accueil.

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `La bombe à l'écran : une sphère qui bat jusqu'au bout de sa mèche`

**À essayer toi-même.** Espace pose une bombe sous le joueur ; elle bat, puis disparaît au bout de 2,5 secondes (sans flammes : tâche 6). Une seule à la fois. Une frappe très brève la pose quand même. On la traverse encore : c'est la tâche suivante. À juger : sa taille, sa couleur, son battement.

**Notion à expliquer :** les copies d'une même forme (`InstancedMesh`) quand elles changent en cours de partie, et le tri de visibilité de la carte graphique.

---

### Task 4 : La bombe est un obstacle

**Files:**
- Modify: `src/games/bombs/simulation/movement.ts`, `src/games/bombs/simulation/match.ts`
- Test: `src/games/bombs/simulation/__tests__/movement.spec.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`

**Interfaces:**
- Produces:

```ts
/** @param bombs les cases occupées par une bombe */
export function move(
  arena: Arena,
  bombs: ReadonlyArray<Position>,
  position: Position,
  direction: Direction,
  distance: number,
  tolerance: number = CORNER_TOLERANCE,
): Position
```

Le paramètre est obligatoire, et placé avec le terrain : un appel qui l'oublierait ne compile pas (l'anticipation locale de l'étape 8 appellera la même fonction).

**La règle, en trois points** (décision 2) :

1. Un joueur *chevauche* une bombe quand il est à moins d'une case de son centre, en `x` comme en `y`.
2. Une bombe ne gêne pas un joueur qui la chevauche : il se déplace comme si elle n'était pas là.
3. Pour un joueur qui ne la chevauche pas, la case de la bombe est fermée comme un pilier. Dans la règle de déplacement, cela touche deux endroits : « s'engager vers le centre suivant », et « la case devant, dans ce couloir, est libre » de l'aide au virage.

Comme un joueur avance de centre en centre, il est à une case exactement de la bombe quand il se tient au centre d'une case voisine : c'est là qu'elle l'arrête, et c'est là qu'il cesse de la chevaucher en sortant.

- [ ] **Step 1 : Écrire les tests.** Dans `movement.spec.ts`, les appels existants à `move` reçoivent `[]` en deuxième argument. Nouveaux tests, sur `arena = createArena(5, 5)`, avec l'aide `afterWith(bomb, x, y, direction, distance)` = `move(arena, [bomb], { x, y }, direction, distance)` :

```ts
describe('avec une bombe', () => {
  it('laisse le poseur sortir de la case de sa bombe', () => {
    expect(afterWith({ x: 0, y: 0 }, 0, 0, 'right', 0.25)).toEqual({ x: 0.25, y: 0 })
  })
  it("le laisse revenir vers le centre tant qu'il la chevauche", () => {
    expect(afterWith({ x: 0, y: 0 }, 0.5, 0, 'left', 0.25)).toEqual({ x: 0.25, y: 0 })
  })
  it("le bloque dès qu'il en est sorti", () => {
    expect(afterWith({ x: 0, y: 0 }, 1, 0, 'left', 0.25)).toEqual({ x: 1, y: 0 })
  })
  it("arrête un joueur qui arrive, au centre de la case d'avant", () => {
    expect(afterWith({ x: 4, y: 0 }, 2.9, 0, 'right', 0.25)).toEqual({ x: 3, y: 0 })
  })
  it('bloque aussi à la verticale', () => {
    expect(afterWith({ x: 0, y: 2 }, 0, 1, 'down', 0.25)).toEqual({ x: 0, y: 1 })
  })
  it("ferme le couloir pour l'aide au virage", () => {
    // Sans la bombe, le joueur glisserait vers le couloir de la colonne 2.
    expect(afterWith({ x: 2, y: 1 }, 1.8, 0, 'down', 0.1)).toEqual({ x: 1.8, y: 0 })
  })
  it('laisse traverser celui qui était à cheval sur la case au moment de la pose', () => {
    expect(afterWith({ x: 2, y: 0 }, 1.4, 0, 'right', 0.25).x).toBeCloseTo(1.65, 9)
  })
  it('deux bombes enferment un joueur dans son coin', () => {
    const bombs = [{ x: 1, y: 0 }, { x: 0, y: 1 }]
    expect(move(arena, bombs, { x: 0, y: 0 }, 'right', 0.25)).toEqual({ x: 0, y: 0 })
    expect(move(arena, bombs, { x: 0, y: 0 }, 'down', 0.25)).toEqual({ x: 0, y: 0 })
  })
})
```

Et une deuxième promenade de 2000 pas, copie de l'existante, sur le terrain 13 × 11 avec les bombes `[{ x: 4, y: 0 }, { x: 6, y: 2 }, { x: 2, y: 6 }, { x: 12, y: 4 }]` : en plus des trois vérifications existantes, à chaque pas le joueur ne chevauche aucune bombe (`Math.abs(next.x - bomb.x) >= 1 || Math.abs(next.y - bomb.y) >= 1` pour chacune).

Dans `match.spec.ts` :

```ts
it('le joueur sort de sa bombe et ne peut plus y revenir', () => {
  const state = createMatch({ ...classic, slots: [1] })
  advance(state, [{ direction: null, bomb: true }])
  for (let i = 0; i < 20; i++) advance(state, [{ direction: 'right', bomb: false }]) // x ≈ 1,17
  for (let i = 0; i < 40; i++) advance(state, [{ direction: 'left', bomb: false }])
  expect(state.players[0]?.x).toBe(1) // arrêté au centre de la case voisine
  expect(state.bombs).toHaveLength(1) // la bombe est toujours là
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation` — Expected : FAIL. L'ancienne `move` prend la liste de bombes pour la position : presque tous les tests de `movement.spec.ts` échouent, anciens et nouveaux ; dans `match.spec.ts`, le joueur retraverse sa bombe.
- [ ] **Step 3 : Modifier `move`** selon les trois points, et lui passer `state.bombs` dans `match.ts`.
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (10 nouveaux tests).
- [ ] **Step 5 : Vérifier dans le navigateur** — `g.pause(true); g.advance(1, null, true); g.advance(20, 'right'); g.advance(40, 'left')` → `g.state()` contient `x=1.00` ; capture : le joueur est arrêté contre sa bombe.
- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `La bombe est un obstacle : on en sort, on n'y revient pas`

**À essayer toi-même.** Pose une bombe, sors de sa case, essaie d'y revenir : tu butes dessus. Pose-la et reste à cheval dessus : tu bouges encore librement. Pose-la à l'entrée d'un couloir, puis essaie d'y tourner un peu tôt : l'aide au virage ne t'y fait pas glisser. À juger : te sens-tu coincé injustement à un moment ?

**Notion à expliquer :** une collision sans rien retenir — la règle se lit dans les positions du moment, pas dans une liste « qui a le droit de passer ».

---

### Task 5 : L'explosion en croix

**Files:**
- Create: `src/games/bombs/simulation/blast.ts`
- Modify: `src/games/bombs/simulation/arena.ts` (la case `BLOCK`), `src/games/bombs/simulation/settings.ts`, `src/games/bombs/simulation/match.ts`
- Test: `src/games/bombs/simulation/__tests__/blast.spec.ts`, `src/games/bombs/simulation/__tests__/arena.spec.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`

**Interfaces:**
- Consumes: `Bomb`, `burnFuses` (tâche 2).
- Produces:

```ts
// arena.ts
/** Un bloc cassable : il arrête une explosion, qui le détruit. */
export const BLOCK = 3
export type Tile = typeof EMPTY | typeof WALL | typeof PILLAR | typeof BLOCK

// settings.ts
export const FLAME_DURATION = 0.5 // secondes pendant lesquelles une flamme reste visible et mortelle
export const FLAME_TICKS = Math.round(FLAME_DURATION * TICKS_PER_SECOND) // 30

// blast.ts
export interface Flame {
  /** Sa case. */
  x: number
  y: number
  /** Pas restants avant qu'elle s'éteigne. */
  ticksLeft: number
}
/** La flamme qui brûle sur la case (x, y), s'il y en a une. */
export function flameAt(flames: ReadonlyArray<Flame>, x: number, y: number): Flame | undefined
/** Fait vieillir les flammes d'un pas et retire celles qui s'éteignent. */
export function ageFlames(state: MatchState): void
/** Fait exploser les bombes dont la mèche est finie. */
export function explodeBombs(state: MatchState): void

// match.ts
export interface MatchState { /* … */ flames: Flame[] }
```

Les blocs n'existent encore dans aucune partie : le tirage arrive à la tâche 9. D'ici là, seuls les tests en posent.

**Ce que fait une explosion :**

1. La bombe quitte `state.bombs`.
2. Une flamme sur sa case. Puis, dans chacune des quatre directions, case après case jusqu'à `range` : un mur ou un pilier arrête le bras avant cette case ; un bloc est noté « détruit », reçoit une flamme, et arrête le bras ; sinon la case reçoit une flamme et le bras continue.
3. Une flamme naît avec `ticksLeft = FLAME_TICKS`. Une seule flamme par case : si la case brûle déjà, sa flamme repart pour une durée entière.
4. Les blocs notés ne deviennent `EMPTY` qu'une fois toutes les bombes du pas explosées (décision 5).

**Un pas, à cette tâche :** `ageFlames`, `burnFuses`, les joueurs, `explodeBombs` (à la place du retrait provisoire), le compteur.

**`describeState` :** `+` pour un bloc, `*` pour une flamme.

- [ ] **Step 1 : Écrire les tests.** Dans `blast.spec.ts`, sur un terrain 7 × 7 dont le seul joueur est loin, dans le coin bas droit :

```ts
const arena7 = (): MatchState => createMatch({ width: 7, height: 7, slots: [2] })
const bomb = (x: number, y: number, range = 2, fuse = 0): Bomb => ({ x, y, owner: 2, range, fuse })
/** Change le contenu d'une case. */
function setTile(state: MatchState, x: number, y: number, tile: Tile): void {
  state.arena.tiles[y * state.arena.width + x] = tile
}
/** La grille dessinée par `describeState`, sans le reste. */
function grid(state: MatchState): string[] {
  return describeState(state).split('\n').slice(1, 1 + state.arena.height)
}

describe('explodeBombs', () => {
  it('part en croix, sur la portée de la bombe', () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2))
    explodeBombs(state)
    expect(grid(state)).toEqual(
      ['..*....', '.#*#.#.', '*****..', '.#*#.#.', '..*....', '.#.#.#.', '......2'],
    )
    expect(state.bombs).toEqual([])
    expect(state.flames.every((flame) => flame.ticksLeft === FLAME_TICKS)).toBe(true)
  })
  it("va plus loin avec une portée plus grande, jusqu'au mur", () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2, 3))
    explodeBombs(state)
    expect(grid(state)).toEqual(
      ['..*....', '.#*#.#.', '******.', '.#*#.#.', '..*....', '.#*#.#.', '......2'],
    )
  })
  it("un pilier l'arrête", () => {
    const state = arena7()
    state.bombs.push(bomb(1, 0))
    explodeBombs(state)
    expect(grid(state).slice(0, 2)).toEqual(['****...', '.#.#.#.'])
  })
  it("un bloc l'arrête, et il est détruit", () => {
    const state = arena7()
    setTile(state, 4, 2, BLOCK)
    state.bombs.push(bomb(2, 2, 3))
    explodeBombs(state)
    expect(tileAt(state.arena, 4, 2)).toBe(EMPTY)
    expect(flameAt(state.flames, 4, 2)).toBeDefined() // la case du bloc brûle
    expect(flameAt(state.flames, 5, 2)).toBeUndefined() // rien au-delà
  })
  it('un bloc protège le bloc qui est derrière lui', () => {
    const state = arena7()
    setTile(state, 3, 2, BLOCK)
    setTile(state, 4, 2, BLOCK)
    state.bombs.push(bomb(2, 2, 3))
    explodeBombs(state)
    expect(tileAt(state.arena, 3, 2)).toBe(EMPTY)
    expect(tileAt(state.arena, 4, 2)).toBe(BLOCK)
  })
  it('un bloc arrête toutes les explosions du même pas', () => {
    const state = arena7()
    setTile(state, 4, 2, BLOCK)
    setTile(state, 5, 2, BLOCK)
    // La première bombe détruit le bloc (4, 2) par le haut ; la seconde y bute quand même.
    state.bombs.push(bomb(4, 0), bomb(2, 2, 3))
    explodeBombs(state)
    expect(tileAt(state.arena, 4, 2)).toBe(EMPTY)
    expect(tileAt(state.arena, 5, 2)).toBe(BLOCK)
  })
  it('une case qui brûle déjà repart pour une durée entière, sans flamme en double', () => {
    const state = arena7()
    state.flames.push({ x: 2, y: 2, ticksLeft: 5 })
    state.bombs.push(bomb(2, 0))
    explodeBombs(state)
    expect(state.flames.filter((flame) => flame.x === 2 && flame.y === 2)).toEqual([
      { x: 2, y: 2, ticksLeft: FLAME_TICKS },
    ])
  })
  it("laisse tranquille une bombe hors d'atteinte dont la mèche n'est pas finie", () => {
    const state = arena7()
    state.bombs.push(bomb(0, 0), bomb(6, 0, 2, 3))
    explodeBombs(state)
    expect(state.bombs).toEqual([bomb(6, 0, 2, 3)])
  })
})

describe('dans une partie', () => {
  it("l'explosion arrive exactement 150 pas après la pose", () => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    advance(state, [{ direction: null, bomb: true }]) // pas 1
    for (let i = 0; i < 149; i++) advance(state, []) // pas 150
    expect(state.flames).toEqual([])
    advance(state, []) // pas 151
    expect(state.bombs).toEqual([])
    expect(flameAt(state.flames, 0, 0)).toBeDefined()
  })
  it("les flammes brûlent 30 pas, puis s'éteignent", () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2, 2, 1))
    advance(state, []) // la mèche tombe à 0 : explosion
    expect(state.flames).toHaveLength(9)
    for (let i = 0; i < 29; i++) advance(state, [])
    expect(state.flames).toHaveLength(9) // trentième pas de flammes
    advance(state, [])
    expect(state.flames).toEqual([])
  })
})
```

Dans `arena.spec.ts` : un bloc n'est pas une case libre (`isWalkable` faux sur une case passée à `BLOCK`). Dans `match.spec.ts` : `createMatch` attend `flames: []` ; un test « dessine les blocs et les flammes » : terrain 5 × 5, un bloc posé en (2, 0), une flamme en (0, 2) → les lignes `'1.+..'` et `'*....'`. Enfin la suite de commandes des deux tests de rejeu (« rejoue exactement la même partie », « reprend à l'identique après un aller-retour en JSON ») commence désormais par une bombe et dure 161 pas — une bombe au premier pas, 30 à droite, 20 en bas, 40 à gauche, 70 sans rien — pour que bombes et flammes fassent elles aussi l'aller-retour en JSON.

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation` — Expected : FAIL, module `../blast` introuvable.
- [ ] **Step 3 : Écrire `blast.ts` ; compléter `arena.ts`, `settings.ts` et `match.ts`.**
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (12 nouveaux tests).
- [ ] **Step 5 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 6 : Commit (avec l'accord de l'auteur)** — Message : `L'explosion : une croix de flammes, arrêtée par les piliers et les blocs`

**À essayer toi-même.** Les flammes ne sont pas encore dessinées, mais elles existent. Dans la console : `g = __ollaga.game; g.pause(true); g.advance(1, null, true); g.advance(150); console.log(g.state())` → une croix de `*` part du coin. Le joueur est encore dessus, indemne : l'élimination est la tâche 8.

**Notion à expliquer :** pourquoi on note les blocs détruits pour ne les retirer qu'à la fin du pas — le résultat ne doit pas dépendre de l'ordre dans lequel on traite les bombes.

---

### Task 6 : Les flammes à l'écran

**Files:**
- Modify: `src/games/bombs/rendering/gameScene.ts`

**Interfaces:**
- Consumes: `MatchState.flames`, `Flame`, `FLAME_TICKS` (tâche 5) ; `createDynamicInstances`, `placeInstances` (tâche 3).

**Dans la scène :** une flamme est un pavé bas et lumineux (`FLAME_SIDE` 0,8 ; `FLAME_HEIGHT` 0,4 ; `FLAME_COLOR` orange vif), dans une matière qui ignore les lumières (`MeshBasicMaterial`) : elle reste vive quelle que soit la lumière de la scène. Elle rétrécit en s'éteignant : sa taille va de 1 à `FLAME_MIN_SCALE` (0,4) à mesure que `ticksLeft` descend de `FLAME_TICKS` à 0. Copies changeantes de capacité `width × height`, replacées à chaque image.

- [ ] **Step 1 : Dessiner les flammes dans `gameScene.ts`.**

- [ ] **Step 2 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan :
  - amener le joueur en (2, 2) : `g.pause(true); g.advance(35, 'right'); g.advance(36, 'down')` (contrôler `x=2.00` et `y` proche de 2 dans `g.state()`, ajuster de quelques pas si besoin) ; `g.advance(1, null, true)` ; s'éloigner : `g.advance(60, 'right')` ; `g.advance(90)` → capture : une croix de neuf flammes autour de (2, 2), aucune sur un pilier, la bombe a disparu ;
  - `g.advance(15)` → capture : les flammes ont rétréci ; `g.advance(15)` → plus aucune ;
  - une bombe dans le coin (0, 0) → les flammes ne débordent pas sur le mur ;
  - console sans erreur ; `__ollaga.activeScenes` vaut 0 sur l'accueil.

- [ ] **Step 3 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 4 : Commit (avec l'accord de l'auteur)** — Message : `Les flammes à l'écran`

**À essayer toi-même.** Pose une bombe et recule : la croix apparaît, sur 2 cases, s'arrête contre les piliers et le mur, rétrécit et s'éteint en une demi-seconde. Pour voir plus grand, passe provisoirement `STARTING_RANGE` à 4 dans `simulation/settings.ts`. Tu peux encore rester dans les flammes sans rien risquer (tâche 8). À juger : distingue-t-on bien sol, pilier, bombe et flamme ? La durée des flammes ?

**Notion à expliquer :** une matière éclairée et une matière qui émet sa propre couleur.

---

### Task 7 : La réaction en chaîne

**Files:**
- Modify: `src/games/bombs/simulation/blast.ts`
- Test: `src/games/bombs/simulation/__tests__/blast.spec.ts`

**Interfaces:**
- Produces: `explodeBombs(state: MatchState): void` — même signature, règle complétée.

**La règle complète :**
- explosent d'abord les bombes dont la mèche est finie, **et celles qui sont posées sur une case qui brûle** ;
- une flamme posée sur la case d'une autre bombe la fait exploser dans le même pas ; la flamme, elle, continue au-delà (décision 4) ;
- une file d'attente, pas de fonction qui se rappelle elle-même : une bombe quitte `state.bombs` au moment où elle entre dans la file, elle ne peut donc exploser qu'une fois ;
- les blocs notés ne sont retirés qu'une fois la file vide.

- [ ] **Step 1 : Écrire les tests** (aides de la tâche 5) :

```ts
describe('réaction en chaîne', () => {
  it('une bombe touchée explose aussitôt, bien avant la fin de sa mèche', () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2), bomb(4, 2, 2, 100))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(grid(state)).toEqual(
      ['..*.*..', '.#*#*#.', '*******', '.#*#*#.', '..*.*..', '.#.#.#.', '......2'],
    )
  })
  it('se propage de bombe en bombe', () => {
    const state = arena7()
    state.bombs.push(bomb(0, 0), bomb(2, 0, 2, 100), bomb(4, 0, 2, 100))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(grid(state).slice(0, 3)).toEqual(['*******', '*#*#*#.', '*.*.*..'])
  })
  it("la flamme traverse la bombe qu'elle déclenche", () => {
    const state = arena7()
    state.bombs.push(bomb(0, 0, 4), bomb(2, 0, 1, 100))
    explodeBombs(state)
    expect(flameAt(state.flames, 4, 0)).toBeDefined() // la seconde, seule, s'arrêterait en (3, 0)
  })
  it("deux bombes qui se touchent n'explosent qu'une fois chacune", () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2), bomb(3, 2))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(state.flames).toHaveLength(10) // dix cases, aucune en double
  })
  it('une bombe posée sur une case qui brûle explose au même pas', () => {
    const state = arena7()
    state.flames.push({ x: 2, y: 2, ticksLeft: 10 })
    state.bombs.push(bomb(2, 2, 2, 150))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(state.flames).toHaveLength(9)
    expect(flameAt(state.flames, 2, 2)?.ticksLeft).toBe(FLAME_TICKS)
  })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation/__tests__/blast.spec.ts` — Expected : FAIL sur les cinq nouveaux tests (la bombe touchée reste en place).
- [ ] **Step 3 : Compléter `explodeBombs`.**
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (5 nouveaux tests) ; ceux de la tâche 5 passent toujours.
- [ ] **Step 5 : Vérifier dans le navigateur** — `STARTING_BOMB_CAPACITY` passé provisoirement à 3 ; par le crochet, trois bombes posées en ligne à deux cases d'écart (cases (0, 0), (2, 0) et (4, 0)), puis avancer jusqu'au pas d'explosion de la première, 150 pas après sa pose → `g.state()` ne cite plus aucune bombe alors que les deux autres avaient encore de la mèche ; capture : les trois croix brûlent ensemble. Remettre 1 (`git diff --stat` ne cite pas `settings.ts`).
- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Réaction en chaîne : une bombe touchée par une flamme explose aussitôt`

**À essayer toi-même.** Avec une seule bombe à la fois, une chaîne est impossible à la main : c'est normal, les bonus arrivent à l'étape 4. Pour la voir, passe provisoirement `STARTING_BOMB_CAPACITY` à 3 dans `simulation/settings.ts`, pose trois bombes en ligne en t'éloignant : la première fait partir les deux autres d'un coup. Remets 1 ensuite.

**Notion à expliquer :** une file d'attente plutôt qu'une fonction qui s'appelle elle-même, pour une cascade dont on ne connaît pas la longueur.

---

### Task 8 : L'élimination, et la partie qui repart

**Files:**
- Modify: `src/games/bombs/simulation/blast.ts`, `src/games/bombs/simulation/match.ts`, `src/games/bombs/rendering/gameScene.ts`, `src/games/bombs/localGame.ts`
- Test: `src/games/bombs/simulation/__tests__/blast.spec.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`, `src/games/bombs/__tests__/localGame.spec.ts`

**Interfaces:**
- Produces:

```ts
// match.ts
export interface Player { /* … */
  /** Faux une fois éliminé : il ne bouge plus, ne pose plus, n'est plus dessiné. */
  alive: boolean
}

// blast.ts
/** Élimine tout joueur en vie dont la case brûle. */
export function eliminatePlayers(state: MatchState): void

// localGame.ts
export interface GameHook { /* … */
  /** Abandonne la partie en cours et en démarre une neuve. */
  restart(): void
}
```

**Les règles :** la case d'un joueur est sa position arrondie (décision 1). `advance` saute les joueurs éliminés ; leurs bombes déjà posées restent et explosent. `advance` suit désormais l'ordre complet des Global Constraints, `eliminatePlayers` en cinquième.

**`describeState` :** un joueur éliminé n'est plus dessiné dans la grille ; chaque ligne de joueur se termine par `alive=true` ou `alive=false`.

**Dans la scène :** le pion d'un joueur éliminé est caché (`visible`).

**Dans `localGame.ts` (provisoire, décision 8) :** quand plus aucun joueur n'est en vie, la boucle compte les pas ; au bout de `RESTART_DELAY_TICKS` (90, soit 1,5 seconde ; constante locale, ce n'est pas un réglage de jeu) elle démarre une partie neuve et remet les positions « d'avant » sur les départs. Le crochet `advance` ne relance jamais tout seul : une vérification pas à pas ne change pas de partie sans le demander. `restart()` relance sur demande.

- [ ] **Step 1 : Écrire les tests.** Dans `blast.spec.ts` (`firstPlayer` et `play` viennent de `helpers.ts`) :

```ts
describe('eliminatePlayers', () => {
  const withPlayerAt = (x: number, y: number): MatchState => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    Object.assign(firstPlayer(state), { x, y })
    return state
  }
  it('élimine le joueur dont la case brûle', () => {
    const state = withPlayerAt(2, 2)
    state.flames.push({ x: 2, y: 2, ticksLeft: 30 })
    eliminatePlayers(state)
    expect(firstPlayer(state).alive).toBe(false)
  })
  it('épargne le joueur de la case voisine', () => {
    const state = withPlayerAt(3, 2)
    state.flames.push({ x: 2, y: 2, ticksLeft: 30 })
    eliminatePlayers(state)
    expect(firstPlayer(state).alive).toBe(true)
  })
  it('à cheval sur deux cases, seul compte le centre du joueur', () => {
    for (const [x, alive] of [[1.49, true], [1.5, false]] as const) {
      const state = withPlayerAt(x, 0)
      state.flames.push({ x: 2, y: 0, ticksLeft: 30 })
      eliminatePlayers(state)
      expect(firstPlayer(state).alive).toBe(alive)
    }
  })
})

describe("l'élimination dans une partie", () => {
  it('le poseur resté sur sa bombe est éliminé par elle', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    play(state, 1, null, true)
    play(state, 149)
    expect(firstPlayer(state).alive).toBe(true)
    play(state, 1)
    expect(firstPlayer(state).alive).toBe(false)
  })
  it("celui qui s'abrite derrière le coin survit", () => {
    const state = createMatch({ width: 13, height: 11, slots: [1] })
    play(state, 18, 'right') // jusqu'à la case voisine
    play(state, 1, null, true) // pas 19 : la bombe, en (1, 0)
    play(state, 36, 'left') // retour au coin
    play(state, 18, 'down') // à l'abri en (0, 1) : le pilier (1, 1) coupe la flamme
    play(state, 96) // pas 169 : l'explosion
    expect(flameAt(state.flames, 0, 0)).toBeDefined()
    expect(firstPlayer(state).alive).toBe(true)
    play(state, 31)
    expect(state.flames).toEqual([])
    expect(firstPlayer(state).alive).toBe(true)
  })
  it('un joueur éliminé ne bouge plus et ne pose plus', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    firstPlayer(state).alive = false
    advance(state, [{ direction: 'right', bomb: true }])
    expect(firstPlayer(state)).toMatchObject({ x: 0, y: 0, facing: 'down' })
    expect(state.bombs).toEqual([])
  })
  it("les bombes d'un joueur éliminé explosent quand même", () => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    play(state, 1, null, true)
    firstPlayer(state).alive = false
    play(state, 150)
    expect(state.bombs).toEqual([])
    expect(state.flames.length).toBeGreaterThan(0)
  })
  it('une flamme encore chaude élimine celui qui y entre', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    state.flames.push({ x: 2, y: 0, ticksLeft: 30 })
    play(state, 25, 'right') // x ≈ 1,46 : encore dans la case 1
    expect(firstPlayer(state).alive).toBe(true)
    play(state, 1, 'right') // x ≈ 1,52 : son centre entre dans la case 2, qui brûle encore 4 pas
    expect(firstPlayer(state).alive).toBe(false)
  })
  it('une flamme éteinte ne fait plus rien', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1] })
    state.flames.push({ x: 2, y: 0, ticksLeft: 20 }) // éteinte au pas 20
    play(state, 26, 'right')
    expect(firstPlayer(state).alive).toBe(true)
  })
})
```

Dans `match.spec.ts` : `createMatch` attend `alive: true` sur chaque joueur ; les textes exacts de `describeState` reçoivent `alive=true` ; un test de plus : un joueur passé à `alive = false` n'apparaît plus dans la grille et sa ligne se termine par `alive=false`.

Dans `localGame.spec.ts` :

```ts
it("relance une partie neuve 1,5 seconde après l'élimination du joueur", () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.advance(1, null, true)
  hook?.advance(150) // le joueur est resté sur sa bombe
  expect(hook?.state()).toContain('alive=false')
  hook?.advance(300) // le crochet, lui, ne relance jamais tout seul
  expect(hook?.state()).toContain('alive=false')

  nextFrame(1000)
  for (let i = 1; i <= 40; i++) nextFrame(1000 + i * 50) // 2 secondes de jeu, 3 pas par image

  const [state, previous] = draw.mock.lastCall ?? []
  expect(state?.players[0]).toMatchObject({ x: 0, y: 0, alive: true })
  expect(state?.tick).toBeLessThan(60) // une partie neuve, pas la suite de l'ancienne
  expect(state?.bombs).toEqual([])
  expect(state?.flames).toEqual([])
  expect(previous?.[0]).toEqual({ x: 0, y: 0 })
})
it('le crochet relance une partie sur demande', () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.advance(12, 'right')
  hook?.restart()
  expect(hook?.state()).toContain('tick 0')
  expect(hook?.state()).toContain('player 1: x=0.00 y=0.00 facing=down alive=true')
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs` — Expected : FAIL (`eliminatePlayers` et `restart` n'existent pas, `alive` absent).
- [ ] **Step 3 : Écrire `eliminatePlayers` ; compléter `match.ts`, `gameScene.ts` et `localGame.ts`.**
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (12 nouveaux tests).
- [ ] **Step 5 : Vérifier dans le navigateur** — `g.pause(true); g.advance(1, null, true); g.advance(150)` → capture : les flammes, plus de pion ; `g.state()` contient `alive=false` ; `g.pause(false)` → 1,5 seconde plus tard le pion est revenu dans son coin, `g.state()` montre un petit numéro de pas et `alive=true` ; console sans erreur.
- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Élimination : une flamme élimine le joueur qu'elle touche, la partie repart`

**À essayer toi-même.** Reste près de ta bombe : tu disparais, et la partie repart 1,5 seconde après. Abrite-toi derrière un pilier : tu survis. Traverse une case juste après l'explosion : elle brûle encore. À juger : (a) à cheval sur deux cases, mourir ou survivre te paraît-il juste ? (b) le délai avant de repartir.

**Notion à expliquer :** la « zone mortelle » d'un personnage (le centre plutôt que tout le corps), et pourquoi les jeux du genre la font généreuse.

---

### Task 9 : Le hasard à graine et le tirage des blocs

**Files:**
- Create: `src/games/bombs/simulation/random.ts`
- Modify: `src/games/bombs/simulation/arena.ts`, `src/games/bombs/simulation/settings.ts`, `eslint.config.ts` (message de la règle sur `Math.random`)
- Test: `src/games/bombs/simulation/__tests__/random.spec.ts`, `src/games/bombs/simulation/__tests__/arena.spec.ts`

**Interfaces:**
- Consumes: `BLOCK` (tâche 5).
- Produces:

```ts
// settings.ts
export const BLOCK_DENSITY = 0.75 // part des cases éligibles qui reçoivent un bloc

// random.ts
/** Un tirage : rend un nombre de 0 (compris) à 1 (exclu). */
export type Random = () => number
/** Crée un tirage reproductible : la même graine donne toujours la même suite de nombres. */
export function createRandom(seed: number): Random
/** Tire un entier de 0 (compris) à `max` (exclu). */
export function randomInt(random: Random, max: number): number

// arena.ts
/** Vrai si la case est un départ ou l'une de ses deux voisines : aucun bloc n'y est posé. */
export function isInSpawnZone(arena: Arena, x: number, y: number): boolean
/** Pose les blocs cassables, au hasard du tirage donné. Modifie le terrain. */
export function addBlocks(arena: Arena, random: Random, density: number = BLOCK_DENSITY): void
```

**Le générateur** est « mulberry32 », un algorithme du domaine public qui tient en quelques lignes ; son corps est donné ici parce que les valeurs de référence du test en dépendent :

```ts
export function createRandom(seed: number): Random {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
```

Chaque ligne sera commentée (ce que font `>>>`, `Math.imul`, la division finale). Limite connue : le tirage garde sa position dans une fermeture, hors de l'état de la partie. Cela suffit tant que le hasard ne sert qu'à créer la partie ; le jour où il servira en cours de partie (bots), sa position devra entrer dans l'état.

**Le tirage des blocs :** (1) les cases éligibles sont les cases `EMPTY` hors zone de départ, dans l'ordre de la grille ; (2) on en retient `Math.round(éligibles × density)` ; (3) pour `i` de 0 à ce nombre exclu : on tire `j = i + randomInt(random, éligibles − i)`, on échange les éléments `i` et `j` de la liste, et la case désormais en `i` devient `BLOCK`. Les quatre coins gardent leur zone, que la place soit occupée ou non. Une zone de départ, ce sont les cases à un pas au plus d'un coin.

- [ ] **Step 1 : Écrire les tests.** Dans `random.spec.ts` :

```ts
it('donne la même suite pour la même graine', () => {
  const one = createRandom(42)
  const other = createRandom(42)
  for (let i = 0; i < 10; i++) expect(other()).toBe(one())
})
it('donne une autre suite pour une autre graine', () => {
  expect(createRandom(43)()).not.toBe(createRandom(42)())
})
it('reste entre 0 compris et 1 exclu', () => {
  const random = createRandom(7)
  for (let i = 0; i < 1000; i++) {
    const value = random()
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThan(1)
  }
})
it("ne change pas d'une version à l'autre (valeurs de référence)", () => {
  const random = createRandom(1)
  expect(random()).toBeCloseTo(0.6270739406, 9)
  expect(random()).toBeCloseTo(0.0027357212, 9)
  expect(random()).toBeCloseTo(0.52744704, 9)
})
it('randomInt tire tous les entiers de 0 à max exclu, et eux seuls', () => {
  const random = createRandom(3)
  const seen = new Set<number>()
  for (let i = 0; i < 1000; i++) seen.add(randomInt(random, 4))
  expect([...seen].sort()).toEqual([0, 1, 2, 3])
})
```

Dans `arena.spec.ts` :

```ts
describe('isInSpawnZone', () => {
  const arena = createArena(13, 11)
  it('couvre chaque départ et ses deux cases voisines', () => {
    for (const [x, y] of [
      [0, 0], [1, 0], [0, 1], [12, 0], [11, 0], [12, 1],
      [0, 10], [1, 10], [0, 9], [12, 10], [11, 10], [12, 9],
    ] as const) {
      expect(isInSpawnZone(arena, x, y)).toBe(true)
    }
  })
  it("s'arrête là", () => {
    for (const [x, y] of [[2, 0], [0, 2], [1, 1], [6, 5], [10, 10]] as const) {
      expect(isInSpawnZone(arena, x, y)).toBe(false)
    }
  })
})

describe('addBlocks', () => {
  const blocksOf = (arena: Arena): number => arena.tiles.filter((tile) => tile === BLOCK).length
  const drawn = (seed: number, density?: number): Arena => {
    const arena = createArena(13, 11)
    addBlocks(arena, createRandom(seed), density)
    return arena
  }

  it.each([['small', 50], ['classic', 76], ['large', 106]] as const)(
    'grille %s : %i blocs',
    (size, expected) => {
      const { width, height } = GRID_SIZES[size]
      const arena = createArena(width, height)
      addBlocks(arena, createRandom(1))
      expect(blocksOf(arena)).toBe(expected)
    },
  )
  it('ne touche ni aux piliers ni aux zones de départ, quelle que soit la graine', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const arena = drawn(seed)
      expect(arena.tiles.filter((tile) => tile === PILLAR)).toHaveLength(30)
      arena.tiles.forEach((tile, index) => {
        const x = index % arena.width
        const y = Math.floor(index / arena.width)
        if (isInSpawnZone(arena, x, y)) expect(tile).toBe(EMPTY)
      })
    }
  })
  it('même graine, même terrain', () => {
    expect(drawn(42).tiles).toEqual(drawn(42).tiles)
  })
  it('une autre graine donne un autre terrain', () => {
    expect(drawn(43).tiles).not.toEqual(drawn(42).tiles)
  })
  it("suit la densité qu'on lui donne", () => {
    expect(blocksOf(drawn(1, 0))).toBe(0)
    expect(blocksOf(drawn(1, 1))).toBe(101) // toutes les cases éligibles
  })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation` — Expected : FAIL, module `../random` introuvable.
- [ ] **Step 3 : Écrire `random.ts` ; compléter `arena.ts` et `settings.ts`.** Dans `eslint.config.ts`, le message de la règle sur `Math.random` devient : `Le hasard passe par une graine : voir simulation/random.ts.`
- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (14 nouveaux tests).
- [ ] **Step 5 : Prouver que la règle mord toujours** — ajouter provisoirement `export const trial = Math.random()` à la fin de `random.ts`. Run : `npx eslint src/games/bombs/simulation` — Expected : 1 erreur `no-restricted-properties`, avec le nouveau message. Retirer la ligne ; relancer — Expected : aucune erreur.
- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Hasard à graine et tirage des blocs cassables`

**À essayer toi-même.** Rien à l'écran à cette tâche, et c'est la seule : le tirage existe mais aucune partie ne s'en sert encore, parce que des blocs qu'on ne verrait pas seraient un piège. Ce que tu peux lire : `npx vitest run src/games/bombs/simulation --reporter=verbose`, où les titres des tests disent la règle.

**Notion à expliquer :** un hasard « à graine » — une suite de nombres qui a l'air imprévisible mais se rejoue à l'identique — et le mélange d'une liste (Fisher-Yates).

---

### Task 10 : Les blocs dans la partie et à l'écran

**Files:**
- Modify: `src/games/bombs/simulation/match.ts`, `src/games/bombs/localGame.ts`, `src/games/bombs/rendering/gameScene.ts`
- Test: `src/games/bombs/simulation/__tests__/match.spec.ts`, `src/games/bombs/simulation/__tests__/bombs.spec.ts`, `src/games/bombs/simulation/__tests__/blast.spec.ts`, `src/games/bombs/__tests__/localGame.spec.ts`

**Interfaces:**
- Consumes: `createRandom`, `addBlocks`, `BLOCK_DENSITY` (tâche 9) ; `createDynamicInstances`, `placeInstances` (tâche 3).
- Produces:

```ts
// match.ts
export interface MatchState {
  tick: number
  /** La graine du tirage : avec elle, on retrouve le même terrain. */
  seed: number
  /* … */
}
export function createMatch(options: {
  width: number
  height: number
  slots: Slot[]
  seed: number
  /** Part des cases éligibles qui reçoivent un bloc ; par défaut, `BLOCK_DENSITY`. */
  blockDensity?: number
}): MatchState

// localGame.ts
/** Démarre une partie neuve ; avec une graine, sur ce terrain-là. */
restart(seed?: number): void
```

**`describeState` :** la première ligne devient `tick 0 seed 42`.

**Dans `localGame.ts` :** la graine de chaque partie est tirée ici, hors de la simulation : `Math.floor(Math.random() * 0x100000000)`.

**Dans la scène :** un bloc est un pavé de la couleur du bois (`BLOCK_COLOR`), plus bas qu'un pilier (`BLOCK_HEIGHT` 0,6 ; `BLOCK_SIDE` 0,9), en copies changeantes de capacité `width × height`. Les blocs changent rarement : `draw` compte les cases `BLOCK` à chaque image (moins de deux cents nombres à lire) et ne replace les copies que si ce nombre a changé ou si le terrain est celui d'une autre partie. La scène suppose que la taille de la grille ne change pas d'une partie à l'autre ; le jour où l'hôte la choisit (étape 6), on recréera la scène.

- [ ] **Step 1 : Adapter les tests existants.** `createMatch` exige une graine : dans `match.spec.ts`, `classic` devient `{ width: 13, height: 11, seed: 1, blockDensity: 0 }` et les terrains 5 × 5 reçoivent `seed: 1, blockDensity: 0` ; de même les aides `open` (`bombs.spec.ts`), `arena7` et les `createMatch` de `blast.spec.ts`. Les textes exacts de `describeState` reçoivent ` seed 1` en première ligne. Dans `localGame.spec.ts`, le test du crochet ne sort plus de la zone de départ : `advance(12, 'right')`, puis `tick 12` et `player 1: x=0.70 y=0.00 facing=right`.

- [ ] **Step 2 : Écrire les nouveaux tests.** Dans `match.spec.ts` :

```ts
describe('les blocs dans la partie', () => {
  const blocksOf = (state: MatchState): number =>
    state.arena.tiles.filter((tile) => tile === BLOCK).length

  it('tire 76 blocs sur la grille classique, et garde la graine', () => {
    const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    expect(state.seed).toBe(42)
    expect(blocksOf(state)).toBe(76)
    expect(describeState(state)).toContain('tick 0 seed 42')
  })
  it('même graine, même partie ; autre graine, autre terrain', () => {
    const create = (seed: number): MatchState => createMatch({ width: 13, height: 11, slots: [1], seed })
    expect(JSON.stringify(create(42))).toBe(JSON.stringify(create(42)))
    expect(create(43).arena.tiles).not.toEqual(create(42).arena.tiles)
  })
  it.each([
    [1, 'right', 'left', 'down'],
    [2, 'left', 'right', 'up'],
    [3, 'left', 'right', 'down'],
    [4, 'right', 'left', 'up'],
  ] as const)("place %i : on peut poser une première bombe et s'abriter", (slot, away, back, shelter) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const state = createMatch({ width: 13, height: 11, slots: [slot], seed })
      play(state, 18, away) // jusqu'à la case voisine
      play(state, 1, null, true) // la bombe
      play(state, 36, back) // retour au coin
      play(state, 18, shelter) // l'autre case voisine, derrière le coin
      play(state, 160) // l'explosion, puis les flammes
      expect(state.players[0]?.alive).toBe(true)
      expect(state.bombs).toEqual([])
      expect(state.flames).toEqual([])
    }
  })
})
```

Dans `localGame.spec.ts` :

```ts
it('le crochet rejoue le même terrain avec la même graine', () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.restart(42)
  const first = hook?.state()
  expect(first).toContain('tick 0 seed 42')
  hook?.restart(42)
  expect(hook?.state()).toBe(first)
  hook?.restart(43)
  expect(hook?.state()).not.toBe(first)
})
it('tire la graine de chaque partie au hasard', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
  game = startLocalGame(canvas)
  expect(window.__ollaga?.game?.state()).toContain('seed 2147483648') // 0,5 × 2³²
  random.mockRestore()
})
```

- [ ] **Step 3 : Les voir échouer** — Run : `npx vitest run src/games/bombs` — Expected : FAIL (la graine est ignorée, aucun bloc, `restart` ne prend pas de graine).
- [ ] **Step 4 : Compléter `match.ts` et `localGame.ts` ; dessiner les blocs dans `gameScene.ts`.**
- [ ] **Step 5 : Les voir passer** — même commande — Expected : PASS (8 nouveaux tests).

- [ ] **Step 6 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan :
  - capture : le terrain rempli de blocs, les quatre coins libres, blocs et piliers distincts au premier regard ; `g.state()` compte 76 `+` ;
  - `g.restart(42)` deux fois → deux captures identiques ; `g.restart(43)` → un autre terrain ;
  - le premier coup : `g.restart(42); g.pause(true); g.advance(18, 'right'); g.advance(1, null, true); g.advance(36, 'left'); g.advance(18, 'down'); g.advance(100)` → `alive=true` ; si la case (2, 0) portait un bloc, il a disparu de la capture comme du texte ;
  - 20 allers-retours `#/` ↔ `#/bombes` → `__ollaga.activeScenes` vaut 0 sur l'accueil et 1 dans le jeu ; console sans erreur.

- [ ] **Step 7 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.
- [ ] **Step 8 : Commit (avec l'accord de l'auteur)** — Message : `Les blocs cassables : tirés à la graine, dessinés, détruits par les explosions`

**À essayer toi-même.** C'est le jeu de l'étape : creuse ton chemin à la bombe depuis ton coin. Chaque partie a un nouveau terrain, et les quatre coins restent libres. Tu peux t'enfermer entre ta bombe et un bloc. Dans la console, `__ollaga.game.restart(42)` rejoue toujours le même terrain. À juger : la densité des blocs (75 %), la différence entre bloc et pilier, leur hauteur — voit-on encore la case de derrière ?

**Notion à expliquer :** pourquoi la graine fait partie de l'état — un terrain bizarre se signale par son numéro, et se rejoue.

---

### Task 11 : Clôture de l'étape

**Files:**
- Modify: `package.json` et `package-lock.json` (version), `README.md`, `CLAUDE.md`

- [ ] **Step 1 : Version 0.3.0** — Run : `npm version 0.3.0 --no-git-tag-version` — Expected : `package.json` et `package-lock.json` affichent `0.3.0` ; aucun commit ni étiquette créé.

- [ ] **Step 2 : Mettre à jour `README.md` et `CLAUDE.md`.** README : la phrase d'état en tête (« Pour l'instant : … ») ; la carte du jeu de bombes (`bombs.ts`, `blast.ts`, `random.ts`, `rendering/instances.ts`, et ce que `arena.ts`, `match.ts`, `keyboard.ts` font en plus) ; « Je veux changer… » (la mèche, la portée, le nombre de bombes, la durée des flammes, la densité des blocs → `simulation/settings.ts` ; la touche de bombe → `keyboard.ts` ; couleurs et tailles des blocs, bombes et flammes → en tête de `rendering/gameScene.ts` ; le délai de relance → `localGame.ts`) ; glossaire (« Graine », « Mèche », « Réaction en chaîne », « Zone de départ ») ; lexique (les mots de la section Vocabulaire). CLAUDE.md : le crochet devient `advance(60, 'right', true)` (le troisième argument demande une bombe au premier pas) et gagne `restart(42)` (même graine, même terrain).

- [ ] **Step 3 : Vérifier le site construit** — Run : `npm run build` — Expected : aucun avertissement de taille ; `__ollaga` absent de tous les fichiers de `dist/assets/` ; `WebGLRenderer` absent de `dist/assets/index-*.js`. Puis, avec `ollaga-preview` : `http://localhost:4175/ollaga/#/bombes` affiche le terrain et ses blocs, Espace pose une bombe, le pied de page annonce `v0.3.0`.

- [ ] **Step 4 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint`, `npx prettier --check src/` — Expected : sans erreur.

- [ ] **Step 5 : Commit (avec l'accord de l'auteur)** — Message : `Version 0.3.0 : carte du projet à jour`

- [ ] **Step 6 : Fusion et mise en ligne — ARRÊT, accord explicite de l'auteur** — après la revue de toute la branche : fusion dans `main`, `git push`, puis contrôle en ligne (`https://dioux-ju.github.io/ollaga/` affiche `v0.3.0`, on pose une bombe, `/ollaga/spike-p2p/` répond toujours).

- [ ] **Step 7 : Essai par l'auteur.** Points de sensation, chacun réglable en une constante :
  - de cette étape : la mèche (2,5 secondes) ; la portée (2 cases) ; la durée des flammes (0,5 seconde) ; la densité des blocs (75 %) ; la zone mortelle au centre du joueur ; le droit de bouger tant qu'on chevauche sa bombe ; une pression d'Espace pour une bombe ; le délai de relance (1,5 seconde) ; couleurs, tailles et lisibilité des blocs, des bombes et des flammes ;
  - toujours en attente de l'étape 2 : la vitesse (3,5 cases par seconde) ; l'aide au virage (0,75 case) ; l'inclinaison et l'ouverture de la caméra ; la hauteur des piliers ; les couleurs ; le pied de page sous le jeu ; le lien « Retour à l'accueil » posé sur l'image.

---

## Reports, pour les plans suivants

- **Étape 4.** La spec dit qu'une partie se conclut « quand il ne reste qu'un joueur ou aucun », et que seul sans bot « c'est un entraînement » : elle ne dit pas quand un entraînement s'arrête (un joueur seul est toujours « le dernier »). À trancher dans le plan de l'étape 4, qui remplacera aussi la relance provisoire de `localGame.ts`.
- **Étape 4.** Les bonus « apparaissent quand les flammes s'éteignent » : la flamme posée sur la case d'un bloc détruit (décision 5) donne ce moment.
- **Étape 5.** Si les bots ont besoin de hasard en cours de partie, la position du tirage devra entrer dans l'état (voir tâche 9).
- **Étape 6.** La scène suppose une taille de grille fixe ; le choix de l'hôte demandera de la recréer.
- **Étape 8.** L'invité anticipe son déplacement avec `move` : il lui faudra la liste des bombes qu'il connaît.
