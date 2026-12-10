# Étape 4 — Bonus, fin de partie, chrono : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Mode d'exécution : le même qu'aux étapes 2 et 3, sauf avis contraire de l'auteur — dans la session, lentement, une tâche à la fois, avec explications (superpowers:executing-plans).

**Goal:** Dans `#/bombes`, les blocs détruits livrent des bonus (bombe, portée, vitesse) qu'on ramasse en marchant dessus ; un chrono de 3 minutes tourne en haut de l'écran ; la partie se conclut (victoire, nul, entraînement terminé), montre son résultat 3 secondes, puis une partie neuve démarre.

**Architecture:** Deux fichiers de règles nouveaux dans `simulation/` : `powerUps.ts` (cacher, faire apparaître, détruire, ramasser) et `ending.ts` (le délai, le résultat, le chrono). `match.ts` garde l'ordre d'un pas, complété. Hors de la simulation, `summary.ts` tire de la partie le petit résumé que Vue affiche (chrono, bonus du joueur, issue) ; `localGame.ts` le transmet par une fonction de rappel, seulement quand il change ; `useBombsGame` l'expose, `MatchHud.vue` et `BombsView.vue` l'affichent par-dessus l'image. Le rendu dessine les bonus au sol, sans rien décider.

**Tech Stack:** Vue 3.5, TypeScript, Vite 8, Vitest (jsdom), ESLint + oxlint + Prettier, Three.js 0.187. Aucune nouvelle dépendance.

**Spec:** `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md` (étape 4 de sa section 11 ; sections 5.2, 5.4, 5.5, 5.7, 7.2, 9).

**Hors de cette étape :**
- les bots, et la règle « plus aucun humain en vie, la partie s'arrête » : étape 5 ;
- le salon et le retour au salon, le compteur de victoires (5.6), l'interruption par l'hôte, la touche Échap : étape 6. Ici, une partie neuve démarre d'elle-même après le résultat : c'est un branchement provisoire, pas une règle ;
- le terrain qui rétrécit en fin de chrono (la spec le remet à plus tard) ;
- le réseau ; les pictos, les animations de ramassage et le décor du donjon (étape 10) ; les sons (étape 11) ;
- les réglages des étapes 2 et 3 : l'auteur les a validés le 2026-12-08, les retouches sont regroupées en fin de projet ;
- toujours reportés de l'étape 1 : le passage sur un écran d'une autre densité sans changement de taille de fenêtre ; les deux tests jugés faibles.

## Ce que ce plan décide là où la spec se tait

Douze choix de Claude. Valider le plan, c'est les valider ; chacun se change facilement tant que le code n'est pas écrit.

1. **Quand un entraînement s'arrête** (question laissée ouverte par le plan de l'étape 3) : comme une partie. Quand son joueur est éliminé, après le délai d'une seconde, ou quand le chrono arrive à zéro. Il n'a pas de vainqueur.
2. **Après le résultat, en attendant le salon** : le résultat reste 3 secondes à l'écran (valeur de la spec), puis une partie neuve démarre sur un nouveau terrain. C'est la relance provisoire de l'étape 3, à la bonne durée ; le salon la remplacera à l'étape 6.
3. **Une fois le résultat tombé, la partie est figée** : plus rien ne bouge, bombes et flammes restent en l'état (arrêt sur image). Le vainqueur ne peut plus mourir. Conséquence : les bombes d'un joueur éliminé explosent toujours, mais seulement tant que la partie dure. Point à juger à l'essai.
4. **Le délai d'une seconde ne repart jamais** : il court depuis le pas où il ne reste qu'un joueur ou aucun. Si le chrono tombe à zéro pendant ce délai : nul. Si les deux tombent au même pas : le survivant gagne.
5. **Les bonus sont tirés à la création de la partie**, avec la graine, *après* les blocs : les terrains des graines déjà connues ne changent pas. Nombre exact, comme pour les blocs : 35 % des blocs, arrondi (27 sur la grille classique). Répartition exacte : 40 % de bombes et 40 % de portées, arrondis, la vitesse reçoit le reste (11, 11 et 5 sur la grille classique).
6. **« Quand les flammes s'éteignent »** veut dire : quand la flamme de la case du bloc détruit s'éteint (30 pas après la destruction). Si une autre explosion rallume la case entre-temps, le bonus attend ; elle ne le détruit pas, puisqu'il n'est pas encore au sol.
7. **Ramasser** : dès que le centre du joueur est sur la case du bonus (la même « case du joueur » que pour les flammes), même à l'arrêt. Au maximum (8 bombes, portée 8, 6 cases par seconde), le bonus est ramassé quand même et disparaît sans effet. À deux sur la case au même pas, il va au joueur de la plus petite place.
8. **La vitesse est une valeur par joueur**, en cases par seconde (3,5 → 4 → … → 6), pas un « niveau ».
9. **Le résultat note *les* vainqueurs** (une liste) : aujourd'hui zéro ou un, mais la spec prévoit que plusieurs bots gagnent ensemble (étape 5). Liste vide : nul, ou entraînement.
10. **Ce que l'écran montre** : en haut, le chrono (`2:59`) et les trois valeurs du joueur (« Bombes 1 », « Portée 2 », « Vitesse 3,5 »), en texte ; à la fin, un message par-dessus l'image : « Victoire ! », « Défaite », « Match nul » ou « Entraînement terminé », suivi de « Nouvelle partie dans un instant… ». Du texte simple : les pictos viendront avec le décor.
11. **Les bonus à l'écran** : trois formes simples, de couleurs différentes — une sphère bleue (bombe), un cône jaune (portée), un losange vert (vitesse).
12. **Des mannequins pour essayer la victoire** (tâche 8, retirable) : en développement seulement, `__ollaga.game.restart(42, 2)` lance une partie avec des joueurs immobiles aux autres places. C'est un outil d'essai, absent du site en ligne ; les bots de l'étape 5 feront le même office. Si l'auteur le trouve superflu, on retire la tâche 8 : les règles de victoire et de nul restent couvertes par les tests.

Et l'ordre d'un pas, complété (voir Global Constraints).

## Vocabulaire

Confirmés depuis la section 10 de la table des noms : bonus → `power-up` ; victoire / défaite → `win` / `loss`.

**« Nul » ne se dit pas `draw`.** Dans le code, `draw` veut déjà dire « dessiner » (`scene.draw`). Le match nul est `tie`.

Nouveaux mots de cette étape :

| Français | Anglais | Où |
|---|---|---|
| bonus | `power-up` | `powerUps.ts`, `PowerUp`, `MatchState.powerUps` |
| sorte (de bonus) | `kind` | `PowerUp.kind`, `PowerUpKind` (`'bomb'`, `'range'`, `'speed'`) |
| caché / cacher | `hidden` / `hide` | `MatchState.hiddenPowerUps`, `hidePowerUps` |
| faire apparaître | `reveal` | `revealPowerUp` |
| détruire | `destroy` | `destroyPowerUp` (comme `destroyed` pour les blocs) |
| ramasser | `pick up` | `pickUpPowerUp` |
| vitesse (d'un joueur) | `speed` | `Player.speed` |
| gain (par bonus) | `gain` | `SPEED_GAIN` |
| maximum | `max` | `MAX_BOMB_CAPACITY`, `MAX_RANGE`, `MAX_SPEED` |
| répartition, part | `share` | `POWER_UP_SHARES` |
| durée de la partie (le chrono) | `match duration` | `MATCH_DURATION`, `MATCH_TICKS` |
| pas restants (au chrono) | `ticks left` | `ticksLeft(state)` — le même mot que pour une flamme |
| secondes restantes | `seconds left` | `MatchSummary.secondsLeft` |
| fin de partie | `ending` | `ending.ts`, `checkEnding` |
| délai avant de conclure | `end delay` | `END_DELAY`, `END_DELAY_TICKS` ; dans l'état : `endsIn` |
| résultat | `result` | `MatchResult`, `MatchState.result` (déjà `LoadResult`) |
| vainqueur | `winner` | `MatchResult.winners` |
| entraînement | `training` | `isTraining`, valeur d'`Outcome` |
| nul | `tie` | valeur d'`Outcome` |
| issue (pour le joueur local) | `outcome` | `Outcome`, `MatchSummary.outcome` |
| affichage du résultat | `result display` | `RESULT_DISPLAY_DURATION`, `RESULT_DISPLAY_TICKS` |
| résumé (pour Vue) | `summary` | `summary.ts`, `MatchSummary`, `refreshSummary` |
| tableau de bord en jeu | `HUD` | `MatchHud.vue`, classes CSS `hud`, `hud__clock`, `hud__item` |
| joueur local | `local` | `LOCAL_SLOT` (déjà `localGame.ts`) |
| nombre de joueurs | `player count` | crochet `restart(seed, playerCount)` |

`result` et `outcome` ne sont pas la même chose : le résultat est un fait de la partie (qui a gagné) ; l'issue est ce que ce résultat veut dire pour le joueur qui regarde l'écran (victoire, défaite…).

Texte de débogage (`describeState`), en plus : un bloc qui cache un bonus s'écrit `B`, `R` ou `S` à la place de `+` ; un bonus au sol s'écrit `b`, `r` ou `s`. Priorité sur une case : joueur, bombe, flamme, bonus au sol, la case. La ligne d'un joueur se termine par ` bombs=1 range=2 speed=3.5`. Dernière ligne, quand il y a lieu : `ends in 37` pendant le délai, puis `result: winner 1` ou `result: no winner`.

## Global Constraints

- Aucune dépendance ajoutée. Tout paquet nouveau serait montré à l'auteur **avant** `npm install`.
- `simulation/` reste du TypeScript pur : ni Vue, ni Three.js, ni page, ni horloge, ni `Math.random` (règle ESLint `ollaga/pure-simulation`). Le hasard passe par `createRandom(seed)`.
- L'état de la partie reste fait d'objets simples, convertibles en JSON tels quels, et **n'est jamais réactif**. Un champ « pas encore » vaut `null`, jamais `undefined` (qui disparaît à la conversion en JSON).
- Vue ne voit jamais l'état : seulement le résumé (`MatchSummary`), un objet neuf envoyé **quand il change** (une fois par seconde pour le chrono), pas à chaque image.
- Valeurs de la spec, recopiées : gain par bonus de vitesse + 0,5 case par seconde, 6 au maximum ; bombes 1 au départ, 8 au maximum ; portée 2 au départ, 8 au maximum ; blocs contenant un bonus 35 % ; répartition bombe 40 %, portée 40 %, vitesse 20 % ; chrono 3 minutes (10 800 pas) ; délai avant de conclure 1 seconde (60 pas) ; affichage du résultat 3 secondes (180 pas).
- **Un pas se joue toujours dans cet ordre** : (1) les flammes vieillissent ; celles qui sont finies s'éteignent, et le bonus qui attendait dessous apparaît ; (2) les mèches raccourcissent ; (3) chaque joueur en vie se tourne, se déplace à sa vitesse, ramasse le bonus de sa case, puis pose sa bombe s'il l'a demandé ; (4) les bombes arrivées au bout explosent, en chaîne ; leurs flammes détruisent les bonus au sol ; (5) les joueurs dont la case brûle sont éliminés ; (6) le compteur de pas avance ; (7) on regarde si la partie est finie : le délai, le résultat, le chrono. **Une fois le résultat tombé, un pas ne fait plus rien.** Conséquences vérifiées par les tests : un bloc détruit au pas T livre son bonus au pas T + 30 ; une élimination au pas T conclut la partie au pas T + 60 ; le chrono conclut au pas qui amène `tick` à 10 800.
- Tous les réglages de jeu vivent dans `simulation/settings.ts`. Les durées s'y écrivent en secondes ; leur conversion en pas est calculée juste à côté.
- Passages critiques (un pas, une image) : aucune allocation quand il ne se passe rien. Le résumé se compare sur place ; le dessin des bonus réutilise ses listes.
- Rendu : formes simples, pièces répétées en `InstancedMesh`, aucune ombre calculée, objets Three.js jamais réactifs. Les trois bonus se distinguent d'un coup d'œil, entre eux et d'une vraie bombe.
- Identifiants en anglais, pris dans la table des noms ou dans la section Vocabulaire ci-dessus ; commentaires, titres de tests, textes affichés et messages d'erreur en français. En-tête de rôle sur chaque fichier, JSDoc sur les exports. Composants atomiques, à props, sans composable.
- Tests à côté du code (`__tests__/*.spec.ts`). Chaque test est écrit et **vu échouer** avant le code qui le fait passer. Les tests écrits en « garde-fou » (ils passent déjà, et doivent continuer de passer) sont signalés comme tels.
- Dépôt public : aucun secret, aucune donnée personnelle.
- Travail sur la branche `etape-04-bonus-fin-chrono`. `git status` avant chaque commit. Un commit par tâche, **avec l'accord de l'auteur** ; message en français terminé par `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. Aucun `git push` sans son accord explicite.
- Après chaque tâche : explication dans la conversation (ce qui a été écrit, fichier par fichier, par où lire, la notion de jeu vidéo du jour), mise à jour de la page d'explication privée (hors dépôt), puis arrêt. Chaque tâche se termine par « À essayer toi-même ».

## Review Focus

Cas que la spec implique et qui ont le plus de chances de gêner un joueur :

1. **Une case rallumée, ou deux bombes sur le même bloc au même pas** → le bonus apparaît une seule fois, quand la case cesse de brûler ; il n'est jamais détruit avant d'être apparu ; rien n'apparaît sous un bloc encore debout. *(tests en tâche 2)*
2. **Ramasser au maximum, à deux sur la même case, ou en mourant** → les plafonds tiennent (8, 8, 6) ; le bonus va à un seul joueur ; un joueur éliminé ne ramasse rien et ne laisse rien tomber. *(tests en tâche 4)*
3. **À la vitesse maximale** → le joueur ne traverse ni pilier ni bombe, l'aide au virage tient, il sort encore de sa bombe. *(tâche 4 : la promenade de 2000 pas rejouée à 6 cases par seconde ; à 0,1 case par pas, le centre ne peut pas sauter une case, donc pas un bonus)*
4. **Fins simultanées** → les deux derniers éliminés au même pas : nul ; le survivant qui meurt pendant le délai : nul ; le chrono qui tombe pendant le délai : nul ; les deux au même pas : le survivant gagne ; après le résultat, une bombe sous le vainqueur n'explose plus. *(tests en tâche 5)*
5. **Autour du résultat et de la relance** → pendant l'arrêt sur image, un joueur qui marchait est dessiné immobile, sans trembler entre deux positions ; une frappe d'Espace pendant l'affichage du résultat ne pose pas de bombe dans la partie suivante ; en pause, les 3 secondes ne s'écoulent pas ; la partie neuve ne garde rien (bonus au sol, résultat, tableau de bord, chrono, position lissée). *(tests en tâches 5 et 6)*

## Fichiers

Tout est sous `src/games/bombs/`, sauf mention contraire.

| Fichier | Rôle |
|---|---|
| `simulation/settings.ts` | *(modifié)* part des blocs à bonus, répartition, plafonds, gain de vitesse, durée de la partie, délai de conclusion, durée d'affichage du résultat |
| `simulation/powerUps.ts` | **nouveau** — un bonus : le cacher au tirage, le faire apparaître, le détruire, le ramasser |
| `simulation/ending.ts` | **nouveau** — la fin de partie : le délai, le résultat, le chrono, l'entraînement |
| `simulation/blast.ts` | *(modifié)* une flamme qui s'éteint révèle le bonus de sa case ; une flamme qui s'allume détruit celui qui est au sol |
| `simulation/match.ts` | *(modifié)* bonus cachés et au sol, vitesse du joueur, `endsIn` et `result` dans l'état ; l'ordre d'un pas ; le texte de débogage |
| `summary.ts` | **nouveau** — le résumé de la partie que Vue affiche |
| `components/MatchHud.vue` | **nouveau** — le tableau de bord : chrono et bonus du joueur |
| `rendering/gameScene.ts` | *(modifié)* dessine les bonus au sol ; un pion par place, jusqu'à quatre (tâche 8) |
| `localGame.ts` | *(modifié)* laisse le résultat 3 secondes puis relance ; transmet le résumé ; crochet `restart(seed, playerCount)` |
| `composables/useBombsGame.ts`, `views/BombsView.vue` | *(modifiés)* exposent et affichent le résumé ; le message de résultat |
| `simulation/__tests__/helpers.ts` | *(modifié)* aides partagées par les tests : `arena7`, `bomb`, `setTile` (venues de `blast.spec.ts`), `hideUnderBlock`, `playerOf` |
| `package.json`, `README.md`, `CLAUDE.md`, la spec et la table des noms | version 0.4.0 ; carte du projet ; vocabulaire et précisions de règles |

`powerUps.ts` et `ending.ts` empruntent à `match.ts` les types `MatchState` et `Player`, que `match.ts` importe en retour : comme pour `bombs.ts` et `blast.ts`, ces imports s'écrivent `import type`, effacés à la compilation.

`gameScene.ts` passera d'environ 470 à 530 lignes. S'il devient pénible à lire, on le découpe dans une tâche à part, sans changer son comportement : à décider à la relecture.

---

### Task 1 : Les bonus cachés sous les blocs

**Files:**
- Modify: `docs/superpowers/specs/2026-12-04-noms-en-anglais.md`, `docs/superpowers/specs/2026-12-03-jeu-de-bombes-design.md`
- Create: `src/games/bombs/simulation/powerUps.ts`
- Modify: `src/games/bombs/simulation/settings.ts`, `src/games/bombs/simulation/match.ts`
- Test: `src/games/bombs/simulation/__tests__/powerUps.spec.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`

**Interfaces:**
- Produces:

```ts
// settings.ts
/** Part des blocs qui cachent un bonus. 0,35 : un peu plus d'un bloc sur trois. */
export const POWER_UP_DENSITY = 0.35
/** La répartition des bonus cachés. La vitesse reçoit ce qui reste après les deux autres. */
export const POWER_UP_SHARES = { bomb: 0.4, range: 0.4, speed: 0.2 }

// powerUps.ts
/** Les trois sortes de bonus. */
export type PowerUpKind = 'bomb' | 'range' | 'speed'
/** Un bonus, caché sous un bloc ou posé au sol. */
export interface PowerUp {
  /** Sa case. */
  x: number
  y: number
  kind: PowerUpKind
}
/** Le bonus de la case (x, y) dans cette liste, s'il y en a un. */
export function powerUpAt(powerUps: ReadonlyArray<PowerUp>, x: number, y: number): PowerUp | undefined
/** Tire quels blocs cachent un bonus, et lequel. Rend la liste des bonus cachés. */
export function hidePowerUps(arena: Arena, random: Random, density?: number): PowerUp[]

// match.ts
export interface MatchState {
  /* … */
  /** Les bonus qu'on ne voit pas encore : sous un bloc, ou sous les flammes du bloc qui vient d'être détruit. */
  hiddenPowerUps: PowerUp[]
  /** Les bonus au sol, qu'on ramasse en marchant dessus. */
  powerUps: PowerUp[]
}
createMatch(options: { /* … */ powerUpDensity?: number }) // par défaut, POWER_UP_DENSITY
```

**La règle du tirage.** `count = Math.round(nombre de blocs × densité)`. On choisit `count` blocs par le même mélange partiel que `addBlocks` (les cases à bloc prises dans l'ordre de la grille, puis `randomInt`). Les `Math.round(count × 0,4)` premiers tirés reçoivent `bomb`, les `Math.round(count × 0,4)` suivants `range` (sans dépasser ce qui reste), les autres `speed`. `createMatch` crée **un seul** générateur à partir de la graine et le passe à `addBlocks`, puis à `hidePowerUps` : les blocs sont tirés d'abord, comme avant.

**`describeState` :** sur une case à bloc qui cache un bonus, la première lettre de sa sorte en majuscule (`B`, `R`, `S`) à la place de `+` ; sur une case qui porte un bonus au sol, la même lettre en minuscule, après le joueur, la bombe et la flamme dans l'ordre de priorité.

- [ ] **Step 1 : Les documents d'abord.** Table des noms : reporter la section Vocabulaire de ce plan dans sa section 2 (« Les mots du jeu »), y compléter le paragraphe sur les signes de `describeState`, et retirer de sa section 10 `bonus` et `victoire / défaite`. Spec du jeu : reporter les décisions 1 à 8 de ce plan, marquées **[Claude]**, dans les sections 5.4 (tirage exact, case rallumée, ramassage, vitesse) et 5.5 (entraînement, partie figée, délai, partie neuve en attendant le salon), et les ajouter à la liste de la section 12.

- [ ] **Step 2 : Écrire les tests.** Nouveau fichier `powerUps.spec.ts` :

```ts
// Tests des bonus : les cacher au tirage, les faire apparaître, les détruire, les ramasser.
import { describe, expect, it } from 'vitest'

import { BLOCK, tileAt } from '../arena'
import { createMatch, type MatchState } from '../match'
import { GRID_SIZES } from '../settings'
import { noBlocks } from './helpers'

/** Une partie sur la grille classique, avec ses blocs et ses bonus tirés à cette graine. */
const classic = (seed: number, options: { powerUpDensity?: number } = {}): MatchState =>
  createMatch({ ...GRID_SIZES.classic, slots: [1], seed, ...options })

/** Le nombre de bonus cachés de chaque sorte, dans l'ordre : bombe, portée, vitesse. */
const hiddenCounts = (state: MatchState): number[] =>
  (['bomb', 'range', 'speed'] as const).map(
    (kind) => state.hiddenPowerUps.filter((powerUp) => powerUp.kind === kind).length,
  )

describe('hidePowerUps', () => {
  it('cache un bonus sous 35 % des blocs, répartis 40 / 40 / 20', () => {
    const state = classic(42)
    expect(state.hiddenPowerUps).toHaveLength(27) // 35 % de 76 blocs
    expect(hiddenCounts(state)).toEqual([11, 11, 5])
    expect(state.powerUps).toEqual([]) // rien au sol au départ
  })

  it.each([
    ['small', 18, [7, 7, 4]],
    ['large', 37, [15, 15, 7]],
  ] as const)('sur la grille %s : %i bonus', (size, total, counts) => {
    const state = createMatch({ ...GRID_SIZES[size], slots: [1], seed: 42 })
    expect(state.hiddenPowerUps).toHaveLength(total)
    expect(hiddenCounts(state)).toEqual(counts)
  })

  it('chaque bonus est sous un bloc, et jamais deux sous le même', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const state = classic(seed)
      const tiles = state.hiddenPowerUps.map((powerUp) => powerUp.y * state.arena.width + powerUp.x)
      expect(new Set(tiles).size).toBe(tiles.length)
      for (const powerUp of state.hiddenPowerUps) {
        expect(tileAt(state.arena, powerUp.x, powerUp.y)).toBe(BLOCK)
      }
    }
  })

  it('même graine, mêmes cachettes ; autre graine, autres cachettes', () => {
    expect(classic(42).hiddenPowerUps).toEqual(classic(42).hiddenPowerUps)
    expect(classic(43).hiddenPowerUps).not.toEqual(classic(42).hiddenPowerUps)
  })

  it("ne change pas le terrain d'une graine : les bonus sont tirés après les blocs", () => {
    const without = classic(42, { powerUpDensity: 0 })
    expect(without.hiddenPowerUps).toEqual([])
    expect(classic(42).arena.tiles).toEqual(without.arena.tiles)
  })

  it('sans bloc, aucun bonus', () => {
    const state = createMatch({ ...GRID_SIZES.classic, slots: [1], ...noBlocks })
    expect(state.hiddenPowerUps).toEqual([])
  })

  it("mélange les sortes : dans l'ordre des cases, elles ne se suivent pas par paquets", () => {
    const state = classic(42)
    const kinds = [...state.hiddenPowerUps]
      .sort((a, b) => a.y * state.arena.width + a.x - (b.y * state.arena.width + b.x))
      .map((powerUp) => powerUp.kind)
    // Rangées par paquets (les bombes, puis les portées, puis les vitesses), la sorte ne
    // changerait que 2 fois d'un bonus au suivant.
    const changes = kinds.filter((kind, index) => index > 0 && kind !== kinds[index - 1]).length
    expect(changes).toBeGreaterThan(2)
  })
})
```

Dans `match.spec.ts`, à la suite des tests de `describeState` :

```ts
describe('les bonus dans le texte de débogage', () => {
  it('un bloc qui cache un bonus porte sa lettre en majuscule', () => {
    const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    const grid = describeState(state).split('\n').slice(1, 12).join('')
    expect(grid.match(/[BRS]/g)).toHaveLength(27)
    expect(grid.match(/B/g)).toHaveLength(11)
    expect(grid.match(/\+/g)).toHaveLength(76 - 27)
  })

  it('un bonus au sol porte sa lettre en minuscule', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    state.powerUps.push(
      { x: 2, y: 0, kind: 'bomb' },
      { x: 3, y: 0, kind: 'range' },
      { x: 4, y: 0, kind: 'speed' },
    )
    expect(describeState(state).split('\n')[1]).toBe('1.brs')
  })
})
```

- [ ] **Step 3 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation` — Expected : FAIL sur les 10 nouveaux tests (`hiddenPowerUps` et `powerUps` n'existent pas dans l'état).

- [ ] **Step 4 : Écrire `powerUps.ts` (`powerUpAt`, `hidePowerUps`), compléter `settings.ts`, `createMatch` et `describeState`.**

- [ ] **Step 5 : Les voir passer** — même commande — Expected : PASS (10 nouveaux tests ; le test existant « même graine, même partie » compare maintenant aussi les cachettes).

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Les bonus cachés : tirés à la graine, sous 35 % des blocs`

**À essayer toi-même.** Rien à l'écran encore. Dans la console : `console.log(__ollaga.game.state())` : les blocs marqués `B`, `R` ou `S` cachent un bonus (bombe, portée, vitesse), les `+` ne cachent rien. `__ollaga.game.restart(42)` deux fois de suite : les mêmes cachettes.

**Notion à expliquer :** l'information cachée — la partie sait d'avance ce que cache chaque bloc, le joueur le découvre en cassant. Pourquoi le décider à la création plutôt qu'au moment où le bloc casse : même graine, même partie, quel que soit l'ordre des explosions.

---

### Task 2 : Le bonus apparaît quand la case s'éteint ; une flamme le détruit

**Files:**
- Modify: `src/games/bombs/simulation/powerUps.ts`, `src/games/bombs/simulation/blast.ts`
- Test: `src/games/bombs/simulation/__tests__/powerUps.spec.ts`, `src/games/bombs/simulation/__tests__/helpers.ts`, `src/games/bombs/simulation/__tests__/blast.spec.ts` (ses aides déménagent)

**Interfaces:**
- Consumes: `MatchState.hiddenPowerUps`, `MatchState.powerUps` (tâche 1).
- Produces:

```ts
// powerUps.ts
/** Fait apparaître au sol le bonus caché sous la case (x, y), s'il y en a un. */
export function revealPowerUp(state: MatchState, x: number, y: number): void
/** Détruit le bonus au sol de la case (x, y), s'il y en a un. */
export function destroyPowerUp(state: MatchState, x: number, y: number): void

// __tests__/helpers.ts — les trois premières viennent telles quelles de blast.spec.ts
export const arena7: () => MatchState // terrain nu de 7 × 7, son seul joueur à la place 2
export const bomb: (x: number, y: number, range?: number, fuse?: number) => Bomb // mèche à 0 par défaut
export function setTile(state: MatchState, x: number, y: number, tile: Tile): void
/** Pose sur la case (x, y) un bloc qui cache ce bonus. */
export function hideUnderBlock(state: MatchState, x: number, y: number, kind: PowerUpKind): void
```

**Dans `blast.ts`.** `ageFlames` appelle `revealPowerUp(state, flame.x, flame.y)` pour chaque flamme qu'il retire. `ignite` reçoit la partie entière (`ignite(state, x, y)`) et commence par `destroyPowerUp(state, x, y)`. `destroyPowerUp` ne regarde que les bonus au sol : celui du bloc qui vient d'être détruit est encore dans `hiddenPowerUps`, il ne risque rien. Une flamme ne peut pas brûler sur un bloc encore debout : un bonus caché sous une flamme qui s'éteint est donc toujours celui d'un bloc détruit, et `revealPowerUp` n'a rien d'autre à vérifier. Quand aucune bombe n'explose, `explodeBombs` rend toujours la main sans rien créer.

- [ ] **Step 1 : Déménager les aides.** `arena7`, `bomb` et `setTile` passent de `blast.spec.ts` à `helpers.ts`, exportées ; `blast.spec.ts` les importe. `helpers.ts` gagne `hideUnderBlock` (un `setTile(…, BLOCK)` et un `push` dans `hiddenPowerUps`). — Run : `npx vitest run src/games/bombs/simulation` — Expected : PASS, rien n'a changé.

- [ ] **Step 2 : Écrire les tests.** À la suite, dans `powerUps.spec.ts` (imports à compléter : `EMPTY` ; `flameAt` de `../blast` ; `FLAME_TICKS` ; `arena7`, `bomb`, `hideUnderBlock`, `play`, `setTile` des aides) :

```ts
// Terrain d'essai de 7 × 7 (voir helpers.ts) : le joueur est dans le coin bas droit, tout se
// passe sur la rangée du haut. Une bombe en (0, 0), de portée 2, atteint (1, 0) et (2, 0).
describe('un bloc détruit livre son bonus', () => {
  it("le bonus apparaît au pas où la flamme de sa case s'éteint, pas avant", () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'range')
    state.bombs.push(bomb(0, 0))
    play(state, 1) // l'explosion : le bloc est détruit, sa case brûle
    expect(tileAt(state.arena, 2, 0)).toBe(EMPTY)
    expect(state.powerUps).toEqual([])
    play(state, FLAME_TICKS - 1) // dernier pas de flamme
    expect(state.powerUps).toEqual([])
    expect(state.hiddenPowerUps).toHaveLength(1)
    play(state, 1) // la flamme s'éteint
    expect(state.powerUps).toEqual([{ x: 2, y: 0, kind: 'range' }])
    expect(state.hiddenPowerUps).toEqual([])
  })

  it('une explosion qui rallume la case retarde le bonus, sans le détruire', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'range')
    // La seconde bombe explose au pas 10 : sa flamme repasse sur la case (2, 0), qui brûle déjà.
    state.bombs.push(bomb(0, 0), bomb(4, 0, 2, 10))
    play(state, 1 + FLAME_TICKS) // pas 31 : sans la seconde bombe, le bonus serait là
    expect(state.powerUps).toEqual([])
    play(state, 8) // pas 39 : dernier pas de la flamme rallumée
    expect(state.powerUps).toEqual([])
    play(state, 1) // pas 40
    expect(state.powerUps).toEqual([{ x: 2, y: 0, kind: 'range' }])
  })

  it('deux bombes qui touchent le bloc au même pas : le bonus apparaît quand même, une seule fois', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'speed')
    state.bombs.push(bomb(0, 0), bomb(4, 0))
    play(state, 1 + FLAME_TICKS)
    expect(state.powerUps).toEqual([{ x: 2, y: 0, kind: 'speed' }])
    expect(state.hiddenPowerUps).toEqual([])
  })

  it('un bonus caché sous un bloc intact reste caché', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 2, 'bomb') // hors d'atteinte de la bombe
    state.bombs.push(bomb(0, 0))
    play(state, 1 + FLAME_TICKS)
    expect(state.powerUps).toEqual([])
    expect(state.hiddenPowerUps).toEqual([{ x: 2, y: 2, kind: 'bomb' }])
  })

  it('un bloc sans bonus ne laisse rien', () => {
    const state = arena7()
    setTile(state, 2, 0, BLOCK)
    state.bombs.push(bomb(0, 0))
    play(state, 1 + FLAME_TICKS)
    expect(tileAt(state.arena, 2, 0)).toBe(EMPTY)
    expect(state.powerUps).toEqual([])
  })
})

describe('une flamme détruit un bonus au sol', () => {
  it('elle le détruit, et continue sa route', () => {
    const state = arena7()
    state.powerUps.push({ x: 1, y: 0, kind: 'bomb' }, { x: 5, y: 0, kind: 'speed' })
    state.bombs.push(bomb(0, 0))
    play(state, 1)
    expect(state.powerUps).toEqual([{ x: 5, y: 0, kind: 'speed' }]) // hors de portée : intact
    expect(flameAt(state.flames, 2, 0)).toBeDefined() // le bonus n'a pas arrêté la flamme
  })

  it('un bonus apparu est détruit par une explosion suivante', () => {
    const state = arena7()
    hideUnderBlock(state, 2, 0, 'range')
    state.bombs.push(bomb(0, 0), bomb(4, 0, 2, 60)) // la seconde, bien après l'extinction
    play(state, 59)
    expect(state.powerUps).toHaveLength(1)
    play(state, 1) // pas 60 : la seconde explose
    expect(state.powerUps).toEqual([])
  })
})
```

- [ ] **Step 3 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation/__tests__/powerUps.spec.ts` — Expected : FAIL sur cinq des sept nouveaux tests (aucun bonus n'apparaît, aucun n'est détruit). « Reste caché » et « ne laisse rien » passent déjà : ce sont des garde-fous, ils doivent continuer de passer après le Step 4.

- [ ] **Step 4 : Écrire `revealPowerUp` et `destroyPowerUp` ; les brancher dans `ageFlames` et `ignite`.**

- [ ] **Step 5 : Les voir passer** — Run : `npx vitest run src/games/bombs/simulation` — Expected : PASS (7 nouveaux tests ; les tests d'explosion de l'étape 3 passent toujours).

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Les bonus apparaissent quand la case s'éteint, une flamme les détruit`

**À essayer toi-même.** Toujours rien à l'écran (c'est la tâche suivante), mais la règle joue. Casse un bloc marqué d'une lettre, attends que la flamme s'éteigne, puis `console.log(__ollaga.game.state())` : la lettre est passée en minuscule, à la place du bloc. Fais exploser une autre bombe à côté : la lettre disparaît.

**Notion à expliquer :** dater un événement par un autre — le bonus n'a pas son propre minuteur, c'est l'extinction de la flamme qui le fait apparaître. Une horloge de moins, et rien à tenir d'accord.

---

### Task 3 : Les bonus à l'écran

**Files:**
- Modify: `src/games/bombs/rendering/gameScene.ts`
- Test: `src/games/bombs/rendering/__tests__/gameScene.spec.ts`

**Interfaces:**
- Consumes: `MatchState.powerUps`, `PowerUp`, `PowerUpKind` (tâche 1) ; `createDynamicInstances`, `placeInstances` (étape 3).
- Produces: rien pour les autres tâches. `GameScene.draw` garde sa signature.

**Le dessin.** En tête de fichier, avec les autres réglages d'apparence :

```ts
/** Couleur de chaque sorte de bonus : bleu pour la bombe, jaune pour la portée, vert pour la vitesse. */
const POWER_UP_COLORS: Record<PowerUpKind, number> = { bomb: 0x4aa3ff, range: 0xffd23f, speed: 0x5fe08a }
/** Demi-largeur d'un bonus, en cases. */
const POWER_UP_SIZE = 0.22
/** Hauteur de son centre au-dessus du sol, en cases : il flotte un peu. */
const POWER_UP_HEIGHT = 0.35
```

Trois jeux de copies changeantes, un par sorte, chacun avec sa forme (`SphereGeometry` pour la bombe, `ConeGeometry` pour la portée, `OctahedronGeometry` pour la vitesse), sa matière `MeshLambertMaterial` à la couleur de la sorte, et un nom : `instances.name = 'power-ups-bomb'`, `'power-ups-range'`, `'power-ups-speed'`. Ils sont ajoutés à la scène **après** les blocs, les bombes et les flammes. Pour ranger les bonus par sorte sans rien créer à chaque image : trois listes créées une fois, vidées puis remplies sur place (comme `blockTiles`), chacune passée à `placeInstances`. Dans `draw`, l'appel se place après les flammes.

- [ ] **Step 1 : Écrire les tests.** Dans `gameScene.spec.ts` (imports à compléter : `type MeshLambertMaterial` de `three`, `type PowerUpKind`) :

```ts
/** Les trois sortes de bonus. */
const KINDS = ['bomb', 'range', 'speed'] as const

/** Les copies groupées qui dessinent les bonus de cette sorte. */
function powerUpsMesh(kind: PowerUpKind): InstancedMesh {
  const mesh = rendered.scene?.getObjectByName(`power-ups-${kind}`)
  if (!(mesh instanceof InstancedMesh)) throw new Error(`aucune copie groupée pour les bonus ${kind}`)
  return mesh
}

it('dessine chaque bonus au sol sur sa case, avec les copies de sa sorte, et rien pour un bonus caché', () => {
  // Sur le terrain de la graine 42, des blocs cachent des bonus : aucun ne doit se voir.
  const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
  const shown = show(state)
  for (const kind of KINDS) expect(shownTiles(powerUpsMesh(kind))).toEqual([])

  state.powerUps.push(
    { x: 2, y: 0, kind: 'bomb' },
    { x: 4, y: 0, kind: 'speed' },
    { x: 0, y: 2, kind: 'bomb' },
  )
  shown.draw(state, state.players, 1)
  expect(shownTiles(powerUpsMesh('bomb'))).toEqual(['0,2', '2,0'])
  expect(shownTiles(powerUpsMesh('range'))).toEqual([])
  expect(shownTiles(powerUpsMesh('speed'))).toEqual(['4,0'])

  state.powerUps.length = 0 // ramassés, ou brûlés
  shown.draw(state, state.players, 1)
  for (const kind of KINDS) expect(shownTiles(powerUpsMesh(kind))).toEqual([])
})

it("les trois sortes n'ont ni la même forme ni la même couleur", () => {
  show(createMatch({ width: 13, height: 11, slots: [1], ...noBlocks }))
  const meshes = KINDS.map(powerUpsMesh)
  expect(new Set(meshes.map((mesh) => mesh.geometry.type)).size).toBe(3)
  const colors = meshes.map((mesh) => (mesh.material as MeshLambertMaterial).color.getHex())
  expect(new Set(colors).size).toBe(3)
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/rendering` — Expected : FAIL, « aucune copie groupée pour les bonus bomb ».

- [ ] **Step 3 : Dessiner les bonus dans `gameScene.ts`.**

- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (2 nouveaux tests ; les tests des blocs et du pion passent toujours).

- [ ] **Step 5 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan :
  - `g = __ollaga.game; g.restart(42); g.pause(true)` ; repérer dans `g.state()` un bloc à lettre proche du coin, le casser avec des `g.advance(…)`, puis laisser passer la flamme : capture, le bonus est là, de la forme et de la couleur de sa lettre ; `g.state()` montre la minuscule sur la même case ;
  - une capture avec les trois sortes visibles (plusieurs blocs cassés) : elles se distinguent entre elles, et d'une bombe posée à côté ;
  - une bombe près d'un bonus au sol : après l'explosion, il a disparu de la capture comme du texte ;
  - 20 allers-retours `#/` ↔ `#/bombes` → `__ollaga.activeScenes` vaut 0 sur l'accueil et 1 dans le jeu ; console sans erreur.

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Les bonus à l'écran : une forme et une couleur par sorte`

**À essayer toi-même.** Casse des blocs : environ un sur trois laisse un bonus, qui apparaît quand la flamme s'éteint. Une explosion suivante le brûle. On ne les ramasse pas encore (tâche 4) : tu passes dessus sans effet. À juger : se distinguent-ils d'un coup d'œil, entre eux et d'une vraie bombe ? La taille, la hauteur ?

**Notion à expliquer :** un objet « à ramasser » doit se lire comme tel — couleur vive, forme qui ne sert à rien d'autre dans le jeu, détaché du sol.

---

### Task 4 : Ramasser — les effets, les plafonds, la vitesse

**Files:**
- Modify: `src/games/bombs/simulation/settings.ts`, `src/games/bombs/simulation/powerUps.ts`, `src/games/bombs/simulation/match.ts`
- Test: `src/games/bombs/simulation/__tests__/powerUps.spec.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`, `src/games/bombs/simulation/__tests__/movement.spec.ts`

**Interfaces:**
- Consumes: `MatchState.powerUps`, `powerUpAt` (tâche 1).
- Produces:

```ts
// settings.ts
/** Nombre maximal de bombes posées en même temps, quel que soit le nombre de bonus ramassés. */
export const MAX_BOMB_CAPACITY = 8
/** Portée maximale d'une explosion, en cases. */
export const MAX_RANGE = 8
/** Ce qu'un bonus de vitesse ajoute, en cases par seconde. */
export const SPEED_GAIN = 0.5
/** Vitesse maximale d'un joueur, en cases par seconde. */
export const MAX_SPEED = 6

// powerUps.ts
/** Le joueur ramasse le bonus de sa case, s'il y en a un : l'effet s'applique, le bonus disparaît. */
export function pickUpPowerUp(state: MatchState, player: Player): void

// match.ts
export interface Player {
  /* … */
  /** Sa vitesse, en cases par seconde. */
  speed: number // BASE_SPEED au départ
}
```

**Dans `advance`.** La constante `DISTANCE_PER_TICK` disparaît : la distance d'un pas est `player.speed * TICK_DURATION`. Le troisième temps du pas devient : se tourner, se déplacer, `pickUpPowerUp(state, player)`, puis poser. Le ramassage est appelé pour chaque joueur en vie, même s'il n'a pas bougé. Le commentaire en tête de `advance` et ceux des temps du pas sont mis à jour.

**L'effet d'un bonus :** `bomb` → `bombCapacity + 1`, au plus `MAX_BOMB_CAPACITY` ; `range` → `range + 1`, au plus `MAX_RANGE` ; `speed` → `speed + SPEED_GAIN`, au plus `MAX_SPEED`. Dans tous les cas le bonus quitte `state.powerUps`.

**`describeState` :** la ligne d'un joueur se termine par ` bombs=${bombCapacity} range=${range} speed=${speed}`.

- [ ] **Step 1 : Adapter les attentes existantes.** Dans `match.spec.ts` : les deux joueurs attendus par « pose chaque joueur sur le départ de sa place » reçoivent `speed: 3.5` ; les trois lignes `player 1: …` comparées en entier (« dessine le terrain et liste les joueurs », « dessine une bombe et la décrit », « ne dessine plus un joueur éliminé ») reçoivent la fin ` bombs=1 range=2 speed=3.5`.

- [ ] **Step 2 : Écrire les tests.** À la suite, dans `powerUps.spec.ts` (imports à compléter : `advance` ; `BASE_SPEED`, `FUSE_TICKS`, `MAX_BOMB_CAPACITY`, `MAX_RANGE`, `MAX_SPEED`, `STARTING_BOMB_CAPACITY` ; `type PowerUpKind` ; `firstPlayer`) :

```ts
describe('ramasser', () => {
  /** Une partie nue de 5 × 5 : le joueur en (0, 0), un bonus au sol deux cases à sa droite. */
  const withPowerUp = (kind: PowerUpKind): MatchState => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    state.powerUps.push({ x: 2, y: 0, kind })
    return state
  }

  it('le bonus est ramassé au pas où le centre du joueur entre dans sa case', () => {
    const state = withPowerUp('bomb')
    play(state, 25, 'right') // x ≈ 1,46 : encore dans la case 1
    expect(state.powerUps).toHaveLength(1)
    play(state, 1, 'right') // x ≈ 1,52 : dans la case 2
    expect(state.powerUps).toEqual([])
    expect(firstPlayer(state).bombCapacity).toBe(STARTING_BOMB_CAPACITY + 1)
  })

  it.each([
    ['bomb', { bombCapacity: 2, range: 2, speed: 3.5 }],
    ['range', { bombCapacity: 1, range: 3, speed: 3.5 }],
    ['speed', { bombCapacity: 1, range: 2, speed: 4 }],
  ] as const)('un bonus %s améliore une seule chose', (kind, expected) => {
    const state = withPowerUp(kind)
    play(state, 26, 'right')
    expect(firstPlayer(state)).toMatchObject(expected)
  })

  it.each([
    ['bomb', 'bombCapacity', MAX_BOMB_CAPACITY],
    ['range', 'range', MAX_RANGE],
    ['speed', 'speed', MAX_SPEED],
  ] as const)('au maximum, un bonus %s est ramassé sans effet', (kind, field, max) => {
    const state = withPowerUp(kind)
    firstPlayer(state)[field] = max
    play(state, 26, 'right')
    expect(state.powerUps).toEqual([])
    expect(firstPlayer(state)[field]).toBe(max)
  })

  it('la vitesse monte de 0,5 par bonus, de 3,5 à 6 cases par seconde, pas au-delà', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    const speeds: number[] = []
    for (let i = 0; i < 6; i++) {
      state.powerUps.push({ x: 0, y: 0, kind: 'speed' }) // sous ses pieds : ramassé sans bouger
      play(state, 1)
      speeds.push(firstPlayer(state).speed)
    }
    expect(speeds).toEqual([4, 4.5, 5, 5.5, 6, 6])
  })

  it('à deux sur la case au même pas, le bonus va au joueur de la plus petite place', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1, 2], ...noBlocks })
    for (const player of state.players) Object.assign(player, { x: 2, y: 2 })
    state.powerUps.push({ x: 2, y: 2, kind: 'range' })
    advance(state, [])
    expect(state.players.map((player) => player.range)).toEqual([3, 2])
    expect(state.powerUps).toEqual([])
  })

  it('un joueur éliminé ne ramasse rien', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    firstPlayer(state).alive = false
    state.powerUps.push({ x: 0, y: 0, kind: 'speed' })
    play(state, 1)
    expect(state.powerUps).toHaveLength(1)
    expect(firstPlayer(state).speed).toBe(BASE_SPEED)
  })

  it("les bonus d'un joueur éliminé disparaissent avec lui : rien ne tombe au sol", () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    Object.assign(firstPlayer(state), { bombCapacity: 3, range: 4, speed: 5 })
    play(state, 1, null, true) // il pose, et reste sur sa bombe
    play(state, FUSE_TICKS)
    expect(firstPlayer(state).alive).toBe(false)
    expect(state.powerUps).toEqual([])
  })
})
```

Dans `match.spec.ts`, avec les tests de `advance` (import à compléter : `MAX_SPEED`) :

```ts
it('chaque joueur avance à sa propre vitesse', () => {
  const state = createMatch({ ...classic, slots: [1, 2] })
  const fast = state.players[1]
  if (fast) fast.speed = MAX_SPEED
  for (let i = 0; i < 60; i++)
    advance(state, [
      { direction: 'right', bomb: false },
      { direction: 'left', bomb: false },
    ])
  expect(state.players[0]?.x).toBeCloseTo(3.5, 6)
  expect(state.players[1]?.x).toBeCloseTo(6, 6) // parti de 12, à 6 cases par seconde
})
```

Dans `movement.spec.ts`, la promenade prend la vitesse en second paramètre — `walk(bombEvery?: number, speed = BASE_SPEED)`, sa distance par pas devient `speed * TICK_DURATION` — et gagne un test :

```ts
it('ne triche pas davantage à la vitesse maximale (les mêmes touches, 6 cases par seconde, une bombe tous les 40 pas)', () => {
  const { distance, hindered, refusedTurns } = walk(40, MAX_SPEED)
  expect(distance).toBeGreaterThan(10)
  expect(hindered).toBeGreaterThan(20)
  expect(refusedTurns).toBeGreaterThan(0)
})
```

Ce dernier test est un garde-fou : il passe dès que `walk` prend la vitesse, sans aucun code nouveau. Il prouve que `move` tient à 0,1 case par pas (vérifié en préparant ce plan).

- [ ] **Step 3 : Les voir échouer** — Run : `npx vitest run src/games/bombs/simulation` — Expected : FAIL sur les attentes adaptées au Step 1 et sur onze des treize nouveaux tests. Passent déjà, en garde-fous : « rien ne tombe au sol » et la promenade à la vitesse maximale.

- [ ] **Step 4 : Compléter `settings.ts`, écrire `pickUpPowerUp`, donner sa vitesse au joueur dans `match.ts`.**

- [ ] **Step 5 : Les voir passer** — même commande — Expected : PASS (13 nouveaux tests).

- [ ] **Step 6 : Vérifier dans le navigateur.** Avec `ollaga-dev` : `g.restart(42)`, casser un bloc à lettre, marcher sur le bonus → il disparaît de l'image, et la ligne `player 1` de `g.state()` montre la valeur montée d'un cran ; avec un bonus de bombe, deux bombes posées d'affilée tiennent ensemble sur le terrain.

- [ ] **Step 7 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 8 : Commit (avec l'accord de l'auteur)** — Message : `Ramasser les bonus : bombes, portée, vitesse, avec leurs plafonds`

**À essayer toi-même.** C'est le jeu de l'étape. Bleu : une bombe de plus, pose-en deux d'affilée. Jaune : la croix s'allonge d'une case. Vert : tu vas plus vite. Avec deux bombes, la réaction en chaîne de l'étape 3 se fait enfin à la main. Dans la console, la fin de la ligne `player 1` donne tes valeurs. À juger : le gain de vitesse (0,5), la vitesse maximale (6 : encore pilotable ?), la part de blocs à bonus (35 %).

**Notion à expliquer :** la montée en puissance et l'effet boule de neige — pourquoi le genre plafonne les bonus, et pourquoi ceux d'un joueur éliminé disparaissent avec lui.

---

### Task 5 : La fin de partie et le chrono, dans les règles

**Files:**
- Create: `src/games/bombs/simulation/ending.ts`
- Modify: `src/games/bombs/simulation/settings.ts`, `src/games/bombs/simulation/match.ts`, `src/games/bombs/localGame.ts`
- Test: `src/games/bombs/simulation/__tests__/ending.spec.ts`, `src/games/bombs/simulation/__tests__/helpers.ts`, `src/games/bombs/simulation/__tests__/match.spec.ts`, `src/games/bombs/simulation/__tests__/blast.spec.ts` (un test adapté), `src/games/bombs/__tests__/localGame.spec.ts`

**Interfaces:**
- Produces:

```ts
// settings.ts
/** Durée d'une partie, en secondes : c'est le chrono. À zéro, la partie est nulle. */
export const MATCH_DURATION = 180
/** La même durée, en pas de simulation (10 800). */
export const MATCH_TICKS = Math.round(MATCH_DURATION * TICKS_PER_SECOND)
/** Délai, en secondes, entre le moment où il ne reste qu'un joueur ou aucun et la conclusion. */
export const END_DELAY = 1
/** Le même délai, en pas de simulation (60). */
export const END_DELAY_TICKS = Math.round(END_DELAY * TICKS_PER_SECOND)
/** Durée d'affichage du résultat, en secondes, avant la suite. */
export const RESULT_DISPLAY_DURATION = 3
/** La même durée, en pas de simulation (180). */
export const RESULT_DISPLAY_TICKS = Math.round(RESULT_DISPLAY_DURATION * TICKS_PER_SECOND)

// ending.ts
/** Le résultat d'une partie finie. */
export interface MatchResult {
  /** Les places des vainqueurs ; vide pour un nul ou un entraînement. */
  winners: Slot[]
}
/** Vrai pour une partie à un seul joueur : un entraînement, sans vainqueur. */
export function isTraining(state: MatchState): boolean
/** Pas restants au chrono ; 0 quand il est écoulé. */
export function ticksLeft(state: MatchState): number
/** Regarde si la partie est finie, et note son résultat. */
export function checkEnding(state: MatchState): void

// match.ts
export interface MatchState {
  /* … */
  /** Pas restants avant de conclure ; null tant qu'il reste plus d'un joueur en vie. */
  endsIn: number | null
  /** Le résultat ; null tant que la partie dure. */
  result: MatchResult | null
}

// __tests__/helpers.ts
/** Le joueur de cette place. */
export function playerOf(state: MatchState, slot: Slot): Player
```

**La règle de `checkEnding`,** septième et dernier temps du pas (après `state.tick += 1`) :
- la partie est « jouée » quand il reste au plus un joueur en vie — au plus zéro dans un entraînement ;
- au pas où elle devient jouée, `endsIn` prend `END_DELAY_TICKS` ; à chaque pas suivant, il diminue de 1 ;
- quand `endsIn` arrive à 0 : `result = { winners }`, avec le seul joueur en vie s'il y en a exactement un et que ce n'est pas un entraînement, sinon une liste vide ; on s'arrête là ;
- sinon, quand `tick` atteint `MATCH_TICKS` : `result = { winners: [] }`.

`advance` commence par `if (state.result) return` : une partie finie ne bouge plus.

**`describeState` :** dernière ligne `result: winner 1` (les places séparées par une espace s'il y en a plusieurs) ou `result: no winner` quand la partie est finie ; sinon `ends in 37` pendant le délai ; sinon rien.

**Dans `localGame.ts`.** La relance provisoire (`RESTART_DELAY_TICKS`, `isAnyoneAlive`, `ticksWithNobody`) disparaît. À chaque pas de la boucle, dans cet ordre : la commande du clavier est lue, **toujours** (une frappe d'Espace faite pendant le résultat est ainsi consommée) ; les positions d'avant sont recopiées, **toujours** (pendant l'arrêt sur image, le dessin ne fait pas trembler un joueur entre deux positions) ; puis, si la partie a son résultat, on compte ce pas au lieu de jouer, et au 180ᵉ (`RESULT_DISPLAY_TICKS`) une partie neuve démarre ; sinon on joue le pas. Le crochet `advance`, lui, ne relance toujours rien.

- [ ] **Step 1 : Adapter un test existant.** Dans `blast.spec.ts`, « les bombes d'un joueur éliminé explosent quand même » crée sa partie avec `slots: [1, 2, 3]` au lieu de `[1]`. Avec un seul joueur, la partie serait figée 60 pas après son élimination, avant l'explosion : la règle ne vaut que tant que la partie dure (décision 3). — Run : `npx vitest run src/games/bombs/simulation/__tests__/blast.spec.ts` — Expected : PASS.

- [ ] **Step 2 : Écrire les tests de la règle.** `helpers.ts` gagne `playerOf` (il lève une erreur si la place est vide). Nouveau fichier `ending.spec.ts` :

```ts
// Tests de la fin de partie : le délai avant de conclure, le vainqueur, le nul, l'entraînement,
// le chrono.
import { describe, expect, it } from 'vitest'

import { isTraining, ticksLeft } from '../ending'
import { createMatch, type MatchState } from '../match'
import { END_DELAY_TICKS, FUSE_TICKS, MATCH_TICKS } from '../settings'
import { firstPlayer, noBlocks, play, playerOf } from './helpers'

/** Un duel sur un terrain nu de 5 × 5 : la place 1 en haut à gauche, la place 2 en bas à droite. */
const duel = (): MatchState => createMatch({ width: 5, height: 5, slots: [1, 2], ...noBlocks })

describe('le délai avant de conclure', () => {
  it("conclut 60 pas après l'élimination : le survivant gagne", () => {
    const state = duel()
    play(state, 1, null, true) // le joueur 1 pose une bombe, et reste dessus
    play(state, FUSE_TICKS) // pas 151 : elle explose, il est éliminé
    expect(playerOf(state, 1).alive).toBe(false)
    expect(state.endsIn).toBe(END_DELAY_TICKS)
    play(state, END_DELAY_TICKS - 1)
    expect(state.result).toBeNull()
    play(state, 1)
    expect(state.result).toEqual({ winners: [2] })
    expect(state.tick).toBe(1 + FUSE_TICKS + END_DELAY_TICKS)
  })

  it('le survivant qui meurt pendant le délai ne gagne pas, et le délai ne repart pas', () => {
    const state = duel()
    playerOf(state, 2).alive = false
    play(state, 30) // le délai court depuis le premier de ces pas
    playerOf(state, 1).alive = false
    play(state, 30)
    expect(state.result).toBeNull() // 60 pas : il en reste un
    play(state, 1)
    expect(state.result).toEqual({ winners: [] })
  })

  it('les deux derniers éliminés au même pas : nul', () => {
    const state = duel()
    for (const player of state.players) player.alive = false
    play(state, 1 + END_DELAY_TICKS)
    expect(state.result).toEqual({ winners: [] })
  })

  it("à trois, la partie continue tant qu'il reste deux joueurs", () => {
    const state = createMatch({ width: 5, height: 5, slots: [1, 2, 3], ...noBlocks })
    playerOf(state, 3).alive = false
    play(state, 200)
    expect(state.endsIn).toBeNull()
    expect(state.result).toBeNull()
  })
})

describe('un entraînement', () => {
  it('dure tant que son joueur est en vie, et finit sans vainqueur', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    expect(isTraining(state)).toBe(true)
    expect(isTraining(duel())).toBe(false)
    play(state, 200)
    expect(state.endsIn).toBeNull()
    firstPlayer(state).alive = false
    play(state, END_DELAY_TICKS)
    expect(state.result).toBeNull()
    play(state, 1)
    expect(state.result).toEqual({ winners: [] })
  })
})

describe('le chrono', () => {
  it('à zéro, la partie est nulle, même avec deux joueurs en vie', () => {
    const state = duel()
    expect(ticksLeft(state)).toBe(MATCH_TICKS)
    play(state, MATCH_TICKS - 1)
    expect(ticksLeft(state)).toBe(1)
    expect(state.result).toBeNull()
    play(state, 1)
    expect(ticksLeft(state)).toBe(0)
    expect(state.result).toEqual({ winners: [] })
  })

  it("s'il tombe pendant le délai, c'est un nul", () => {
    const state = duel()
    state.tick = MATCH_TICKS - 30
    playerOf(state, 2).alive = false
    play(state, 29)
    expect(state.result).toBeNull()
    play(state, 1)
    expect(state.result).toEqual({ winners: [] })
  })

  it('le délai et le chrono au même pas : le survivant gagne', () => {
    const state = duel()
    state.tick = MATCH_TICKS - (1 + END_DELAY_TICKS)
    playerOf(state, 2).alive = false
    play(state, 1 + END_DELAY_TICKS)
    expect(state.tick).toBe(MATCH_TICKS)
    expect(state.result).toEqual({ winners: [1] })
  })
})

describe('une fois le résultat tombé', () => {
  it('plus rien ne bouge', () => {
    const state = duel()
    playerOf(state, 2).alive = false
    play(state, 1 + END_DELAY_TICKS)
    expect(state.result).toEqual({ winners: [1] })
    state.bombs.push({ x: 0, y: 0, owner: 2, range: 2, fuse: 1 }) // une bombe sous le vainqueur
    const frozen = JSON.stringify(state)
    play(state, 100, 'right', true)
    expect(JSON.stringify(state)).toBe(frozen)
  })
})
```

Dans `match.spec.ts`, avec les tests de `describeState` (imports à compléter : `END_DELAY_TICKS`, `playerOf`) :

```ts
it('dit où en est la fin de partie', () => {
  const state = createMatch({ ...classic, slots: [1, 2] })
  expect(describeState(state)).not.toContain('ends in')
  playerOf(state, 2).alive = false
  play(state, 1)
  expect(describeState(state)).toContain('ends in 60')
  play(state, END_DELAY_TICKS)
  expect(describeState(state)).toContain('result: winner 1')
  expect(describeState(state)).not.toContain('ends in')
})

it("écrit « no winner » quand personne ne gagne", () => {
  const state = createMatch({ ...classic, slots: [1] })
  state.result = { winners: [] }
  expect(describeState(state)).toContain('result: no winner')
})
```

- [ ] **Step 3 : Écrire les tests du branchement.** Dans `localGame.spec.ts` (import à compléter : `MATCH_TICKS`), le test « relance une partie neuve 1,5 seconde après chaque élimination… » est **remplacé** par le premier des quatre tests ci-dessous :

```ts
it("laisse le résultat 3 secondes à l'écran, puis démarre une partie neuve qui ne garde rien de l'ancienne", () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game

  /** Le moment de la prochaine image. Les images se suivent à 50 ms : 3 pas chacune. */
  let time = 1000
  /** Fait arriver une image, et rend ce que le dessin a reçu à ce moment-là. */
  function playFrame() {
    nextFrame(time)
    time += 50
    const [state, previous] = draw.mock.lastCall ?? []
    // La position d'avant est réécrite sur place à chaque pas : on en garde une copie.
    return { state, previous: { ...previous?.[0] } }
  }

  // Première fin : le joueur reste sur sa bombe, une case à droite du coin. Le crochet joue le
  // délai d'une seconde et bien au-delà : le résultat tombe, mais lui ne relance jamais rien.
  hook?.advance(18, 'right')
  hook?.advance(1, null, true)
  hook?.advance(150)
  expect(hook?.state()).toContain('alive=false')
  hook?.advance(300)
  expect(hook?.state()).toContain('result: no winner')

  let image = playFrame() // première image : aucun temps écoulé, aucun pas compté
  for (let i = 0; i < 59; i++) image = playFrame() // 177 pas d'affichage : pas encore 3 secondes
  expect(image.state?.result).toEqual({ winners: [] })

  // Le 180e pas est le dernier de l'image suivante : elle montre la partie neuve telle quelle.
  image = playFrame()
  expect(image.state?.tick).toBe(0)
  expect(image.state?.result).toBeNull()
  expect(image.state?.endsIn).toBeNull()
  expect(image.state?.players[0]).toMatchObject({ x: 0, y: 0, alive: true })
  expect(image.state?.bombs).toEqual([])
  expect(image.state?.flames).toEqual([])
  expect(image.state?.powerUps).toEqual([])
  // La position d'avant est repartie du coin. Sans cela, cette image ferait glisser le pion
  // depuis l'endroit de l'élimination.
  expect(image.previous).toEqual({ x: 0, y: 0 })

  // Seconde fin : cette fois ce sont les images qui jouent le délai d'une seconde, puis les
  // 3 secondes repartent de zéro.
  hook?.advance(1, null, true)
  hook?.advance(150)
  for (let i = 0; i < 20; i++) image = playFrame() // 60 pas : le résultat tombe au dernier
  expect(image.state?.result).toEqual({ winners: [] })
  for (let i = 0; i < 59; i++) image = playFrame() // 177 pas d'affichage
  expect(image.state?.result).not.toBeNull()
  image = playFrame()
  expect(image.state?.players[0]?.alive).toBe(true)
})

it("une fois le résultat tombé, l'image montre le joueur immobile, là où il s'est arrêté", () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.restart(42) // sur ce terrain, un bloc arrête le joueur au centre de la case (1, 0)
  hook?.advance(MATCH_TICKS - 10, 'right') // il reste 10 pas au chrono
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }))
  nextFrame(1000) // première image : aucun pas
  for (let i = 1; i <= 4; i++) nextFrame(1000 + i * 50) // 12 pas : le chrono tombe au 10e

  const [state, previous] = draw.mock.lastCall ?? []
  expect(state?.result).toEqual({ winners: [] })
  expect(state?.players[0]?.x).toBeCloseTo(1 - 10 * ONE_TICK, 6) // il marchait encore
  // La position d'avant a rejoint la position actuelle : quel que soit le lissage, le pion ne
  // tremble pas entre les deux.
  expect(previous?.[0]?.x).toBe(state?.players[0]?.x)
})

it("une frappe d'Espace pendant l'affichage du résultat ne pose pas de bombe dans la partie suivante", () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.advance(1, null, true)
  hook?.advance(150 + 60) // éliminé, puis le résultat

  let time = 1000
  nextFrame(time) // première image : aucun pas
  for (let i = 0; i < 59; i++) nextFrame((time += 50)) // 177 pas d'affichage
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
  nextFrame((time += 50)) // la relance, au dernier pas de cette image
  nextFrame((time += 50)) // trois pas de la partie neuve

  const [state] = draw.mock.lastCall ?? []
  expect(state?.tick).toBe(3)
  expect(state?.bombs).toEqual([])
})

it("en pause, les 3 secondes du résultat ne s'écoulent pas", () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.advance(1, null, true)
  hook?.advance(150 + 60)
  hook?.pause(true)

  let time = 1000
  nextFrame(time)
  for (let i = 0; i < 100; i++) nextFrame((time += 50))
  expect(hook?.state()).toContain('result: no winner')
})
```

- [ ] **Step 4 : Les voir échouer** — Run : `npx vitest run src/games/bombs` — Expected : FAIL sur les 9 tests de `ending.spec.ts`, les 2 de `match.spec.ts` et les 4 de `localGame.spec.ts` (`endsIn` et `result` n'existent pas ; la relance se fait encore à 1,5 seconde).

- [ ] **Step 5 : Écrire `ending.ts`, compléter `settings.ts`, `match.ts` (l'état, le septième temps du pas, la sortie immédiate, le texte) et `localGame.ts`.**

- [ ] **Step 6 : Les voir passer** — même commande — Expected : PASS (15 tests nouveaux ou réécrits).

- [ ] **Step 7 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan :
  - `g = __ollaga.game; g.pause(true); g.advance(1, null, true); g.advance(150)` → `g.state()` finit par `ends in 60` ; `g.advance(60)` → `result: no winner` ; `g.advance(500)` → le texte ne change plus ; `g.pause(false)` → 3 secondes plus tard, un nouveau terrain ;
  - en jouant : se faire exploser → une seconde de jeu, arrêt sur image, 3 secondes, partie neuve ;
  - le chrono : `g.restart(42); g.advance(10740)` → une seconde plus tard tout se fige, joueur en vie ; puis partie neuve ;
  - quitter vers `#/` pendant l'arrêt sur image, revenir : `__ollaga.activeScenes` vaut 0 puis 1, console sans erreur.

- [ ] **Step 8 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 9 : Commit (avec l'accord de l'auteur)** — Message : `La fin de partie : délai d'une seconde, résultat, chrono de 3 minutes`

**À essayer toi-même.** Fais-toi exploser : le jeu continue une seconde, puis tout se fige ; 3 secondes plus tard, une partie neuve démarre. Rien ne l'annonce encore à l'écran : le chrono et le texte du résultat arrivent aux deux tâches suivantes. Le chrono tourne déjà : dans la console, `__ollaga.game.advance(10740)` le met à une seconde de la fin — attends, tout se fige alors que tu es en vie. À juger : l'arrêt sur image.

**Notion à expliquer :** la petite machine à états d'une partie (en cours → jouée, on attend → finie), et le délai de grâce : pourquoi on ne conclut pas à la seconde même où il ne reste qu'un joueur.

---

### Task 6 : Le résumé pour Vue, et le tableau de bord

**Files:**
- Create: `src/games/bombs/summary.ts`, `src/games/bombs/components/MatchHud.vue`
- Modify: `src/games/bombs/localGame.ts`, `src/games/bombs/composables/useBombsGame.ts`, `src/games/bombs/views/BombsView.vue`
- Test: `src/games/bombs/__tests__/summary.spec.ts`, `src/games/bombs/__tests__/MatchHud.spec.ts`, `src/games/bombs/__tests__/localGame.spec.ts`, `src/games/bombs/__tests__/BombsView.spec.ts`

**Interfaces:**
- Consumes: `Player.bombCapacity`, `range`, `speed` (tâche 4) ; `MatchState.result`, `isTraining`, `ticksLeft` (tâche 5).
- Produces:

```ts
// summary.ts
/** Ce que le résultat veut dire pour le joueur local. */
export type Outcome = 'win' | 'loss' | 'tie' | 'training'

/** Ce que Vue affiche de la partie : quelques valeurs, jamais l'état lui-même. */
export interface MatchSummary {
  /** Secondes restantes au chrono, arrondies vers le haut. */
  secondsLeft: number
  /** Les bonus du joueur local. */
  bombCapacity: number
  range: number
  /** En cases par seconde. */
  speed: number
  /** L'issue pour le joueur local ; null tant que la partie dure. */
  outcome: Outcome | null
}
/** Un résumé vide, qu'aucune partie ne peut donner : le premier `refreshSummary` le remplit. */
export function createSummary(): MatchSummary
/**
 * Met le résumé à jour d'après la partie, pour le joueur de cette place.
 * Rend vrai si quelque chose a changé.
 */
export function refreshSummary(summary: MatchSummary, state: MatchState, slot: Slot): boolean

// localGame.ts
/** La place du joueur de cet ordinateur. */
const LOCAL_SLOT: Slot = 1
export function startLocalGame(
  canvas: HTMLCanvasElement,
  /** Appelée avec un résumé neuf chaque fois que quelque chose y change. */
  onSummary?: (summary: MatchSummary) => void,
): LocalGame

// composables/useBombsGame.ts
export function useBombsGame(canvas: Readonly<ShallowRef<HTMLCanvasElement | null>>): {
  error: Readonly<Ref<string | null>>
  /** Le résumé de la partie en cours ; null tant que le jeu n'a rien envoyé. */
  summary: Readonly<ShallowRef<MatchSummary | null>>
}

// components/MatchHud.vue
defineProps<{ secondsLeft: number; bombCapacity: number; range: number; speed: number }>()
```

**Le résumé.** `secondsLeft = Math.ceil(ticksLeft(state) / TICKS_PER_SECOND)`. L'issue : pas de résultat → `null` ; entraînement → `'training'` ; le joueur local est parmi les vainqueurs → `'win'` ; il y a un vainqueur et ce n'est pas lui → `'loss'` ; aucun vainqueur → `'tie'`. `createSummary` rend `{ secondsLeft: -1, bombCapacity: 0, range: 0, speed: 0, outcome: null }`. `refreshSummary` compare chaque valeur à celle du résumé et ne réécrit que ce qui diffère : il ne crée aucun objet.

**Le branchement.** `localGame.ts` garde un seul résumé, réécrit sur place. À chaque image, après les pas et avant le dessin : `if (refreshSummary(summary, state, LOCAL_SLOT)) onSummary?.({ ...summary })`. Vue reçoit donc une copie neuve, et seulement quand une valeur a changé : une fois par seconde pour le chrono. Le composable range cette copie dans un `shallowRef` et l'expose en lecture seule.

**Le tableau de bord.** `MatchHud.vue` est un composant atomique, sans composable :

```html
<ul class="hud">
  <li class="hud__clock">2:59</li>
  <li class="hud__item">Bombes <strong>1</strong></li>
  <li class="hud__item">Portée <strong>2</strong></li>
  <li class="hud__item">Vitesse <strong>3,5</strong></li>
</ul>
```

Le chrono s'écrit `minutes:secondes`, les secondes sur deux chiffres ; la vitesse avec une virgule, sans décimale inutile (« 4 », « 4,5 »). Dans `BombsView.vue`, il est posé en haut au centre, par-dessus la toile, classe `bombs__hud`, affiché dès que `summary` n'est plus nul ; ses quatre props sont passées une par une (pas de `v-bind="summary"` : l'issue n'est pas une prop du tableau de bord).

- [ ] **Step 1 : Écrire les tests.** Nouveau fichier `summary.spec.ts` :

```ts
// Tests du résumé de la partie : ce que Vue affiche, et le signal « quelque chose a changé ».
import { describe, expect, it } from 'vitest'

import { type Slot } from '../simulation/arena'
import { createMatch, type MatchState } from '../simulation/match'
import { noBlocks, play, playerOf } from '../simulation/__tests__/helpers'
import { createSummary, refreshSummary, type Outcome } from '../summary'

/** Un duel sur un terrain nu de 5 × 5. */
const duel = (): MatchState => createMatch({ width: 5, height: 5, slots: [1, 2], ...noBlocks })

describe('refreshSummary', () => {
  it('remplit le résumé du joueur local, et dit si quelque chose a changé', () => {
    const state = duel()
    const summary = createSummary()
    expect(refreshSummary(summary, state, 2)).toBe(true)
    expect(summary).toEqual({ secondsLeft: 180, bombCapacity: 1, range: 2, speed: 3.5, outcome: null })
    expect(refreshSummary(summary, state, 2)).toBe(false)

    playerOf(state, 1).range = 5 // un autre joueur : rien ne change pour le joueur local
    expect(refreshSummary(summary, state, 2)).toBe(false)
    playerOf(state, 2).range = 3
    expect(refreshSummary(summary, state, 2)).toBe(true)
    expect(summary.range).toBe(3)
  })

  it('compte le chrono en secondes entières, arrondies vers le haut', () => {
    const state = duel()
    const summary = createSummary()
    refreshSummary(summary, state, 1)
    play(state, 1)
    expect(refreshSummary(summary, state, 1)).toBe(false) // 179,98 secondes : toujours « 3:00 »
    play(state, 59)
    expect(refreshSummary(summary, state, 1)).toBe(true)
    expect(summary.secondsLeft).toBe(179)
  })

  it("donne l'issue du point de vue du joueur local", () => {
    const outcomeFor = (state: MatchState, slot: Slot): Outcome | null => {
      const summary = createSummary()
      refreshSummary(summary, state, slot)
      return summary.outcome
    }

    const won = duel()
    expect(outcomeFor(won, 1)).toBeNull() // la partie dure
    won.result = { winners: [1] }
    expect(outcomeFor(won, 1)).toBe('win')
    expect(outcomeFor(won, 2)).toBe('loss')

    const tied = duel()
    tied.result = { winners: [] }
    expect(outcomeFor(tied, 1)).toBe('tie')

    const training = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    training.result = { winners: [] }
    expect(outcomeFor(training, 1)).toBe('training')
  })
})
```

Nouveau fichier `MatchHud.spec.ts` :

```ts
// Tests du tableau de bord : le chrono et les trois valeurs du joueur, mis en forme.
import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import MatchHud from '../components/MatchHud.vue'

/** Monte le tableau de bord d'un début de partie, dont un test change ce qui l'intéresse. */
const mountHud = (props: { secondsLeft?: number; bombCapacity?: number; range?: number; speed?: number } = {}) =>
  mount(MatchHud, { props: { secondsLeft: 180, bombCapacity: 1, range: 2, speed: 3.5, ...props } })

describe('MatchHud', () => {
  it.each([
    [180, '3:00'],
    [179, '2:59'],
    [65, '1:05'],
    [5, '0:05'],
    [0, '0:00'],
  ])('écrit %i secondes « %s »', (secondsLeft, text) => {
    expect(mountHud({ secondsLeft }).get('.hud__clock').text()).toBe(text)
  })

  it('affiche les trois valeurs du joueur', () => {
    const text = mountHud({ bombCapacity: 2, range: 3, speed: 4.5 }).text()
    expect(text).toMatch(/Bombes\s*2/)
    expect(text).toMatch(/Portée\s*3/)
    expect(text).toMatch(/Vitesse\s*4,5/)
  })

  it('écrit une vitesse entière sans virgule', () => {
    expect(mountHud({ speed: 4 }).text()).toMatch(/Vitesse\s*4$/)
  })
})
```

Dans `localGame.spec.ts` (import à compléter : `type MatchSummary`) :

```ts
it('prévient Vue quand le résumé change, et seulement à ce moment-là', () => {
  const onSummary = vi.fn<(summary: MatchSummary) => void>()
  game = startLocalGame(canvas, onSummary)
  nextFrame(1000)
  expect(onSummary).toHaveBeenCalledTimes(1)
  expect(onSummary).toHaveBeenLastCalledWith({
    secondsLeft: 180,
    bombCapacity: 1,
    range: 2,
    speed: 3.5,
    outcome: null,
  })
  nextFrame(1016)
  nextFrame(1033)
  expect(onSummary).toHaveBeenCalledTimes(1) // rien n'a changé : Vue n'est pas réveillé

  // Comme après un bonus de portée : le test écrit dans le vrai état, que le dessin a reçu.
  const [state] = draw.mock.lastCall ?? []
  const player = state?.players[0]
  if (player) player.range = 3
  nextFrame(1050)
  expect(onSummary).toHaveBeenCalledTimes(2)
  expect(onSummary).toHaveBeenLastCalledWith(expect.objectContaining({ range: 3 }))
  // Vue reçoit chaque fois un objet neuf, jamais celui que le jeu réécrit sur place.
  expect(onSummary.mock.calls[1]?.[0]).not.toBe(onSummary.mock.calls[0]?.[0])
})

it("annonce l'issue, puis repart des valeurs de départ à la partie suivante", () => {
  const onSummary = vi.fn<(summary: MatchSummary) => void>()
  game = startLocalGame(canvas, onSummary)
  const hook = window.__ollaga?.game
  hook?.advance(1, null, true)
  hook?.advance(150 + 60) // éliminé, puis le résultat

  let time = 1000
  nextFrame(time)
  expect(onSummary).toHaveBeenLastCalledWith(expect.objectContaining({ outcome: 'training' }))
  for (let i = 0; i < 60; i++) nextFrame((time += 50)) // 180 pas : la relance
  expect(onSummary).toHaveBeenLastCalledWith({
    secondsLeft: 180,
    bombCapacity: 1,
    range: 2,
    speed: 3.5,
    outcome: null,
  })
})
```

Dans `BombsView.spec.ts` (imports à compléter : `MatchHud`, `type MatchSummary`), deux aides en tête de fichier et un test dans « quand la 3D démarre » ; le test existant « démarre le jeu sur la toile de la vue » attend désormais `toHaveBeenCalledWith(view.get('canvas').element, expect.any(Function))` :

```ts
/** Un résumé de début de partie, dont un test change ce qui l'intéresse. */
const summaryWith = (changes: Partial<MatchSummary> = {}): MatchSummary => ({
  secondsLeft: 180,
  bombCapacity: 1,
  range: 2,
  speed: 3.5,
  outcome: null,
  ...changes,
})

/** Fait comme si le jeu envoyait ce résumé à la vue : il appelle la fonction qu'elle lui a confiée. */
async function sendSummary(summary: MatchSummary): Promise<void> {
  vi.mocked(startLocalGame).mock.lastCall?.[1]?.(summary)
  await nextTick()
}

it('affiche le tableau de bord dès que le jeu envoie un résumé', async () => {
  mockGame()
  const view = mount(BombsView)
  expect(view.findComponent(MatchHud).exists()).toBe(false)

  await sendSummary(summaryWith({ secondsLeft: 125, bombCapacity: 2 }))

  expect(view.getComponent(MatchHud).props()).toEqual({
    secondsLeft: 125,
    bombCapacity: 2,
    range: 2,
    speed: 3.5,
  })
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs` — Expected : FAIL (`summary.ts` et `MatchHud.vue` n'existent pas ; `startLocalGame` ignore son second argument).

- [ ] **Step 3 : Écrire `summary.ts` et `MatchHud.vue` ; brancher le résumé dans `localGame.ts`, `useBombsGame.ts` et `BombsView.vue`.**

- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (3 + 7 + 2 + 1 nouveaux tests, et le test adapté).

- [ ] **Step 5 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan : capture du tableau de bord en haut de l'image, lisible sur le décor, sans recouvrir le lien « Retour à l'accueil » ; le chrono descend d'une seconde par seconde ; un bonus ramassé change sa valeur aussitôt ; `g.advance(10680)` → le chrono affiche `0:02` ; fenêtre étroite (mobile) : le tableau de bord tient dans la largeur.

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Le tableau de bord : chrono et bonus du joueur, sans que Vue surveille la partie`

**À essayer toi-même.** En haut de l'écran : `3:00` qui descend, puis « Bombes 1 », « Portée 2 », « Vitesse 3,5 ». Ramasse un bonus : sa valeur change aussitôt. Avec les outils Vue du navigateur, le composant `MatchHud` ne se redessine qu'une fois par seconde, ou quand tu ramasses quelque chose. À juger : la place du tableau de bord, sa taille, sa lisibilité sur le décor.

**Notion à expliquer :** le HUD (« affichage tête haute ») : ce qu'on écrit par-dessus l'image du jeu. La frontière entre le monde « temps réel » (la toile, 60 fois par seconde, jamais réactive) et le monde « réactif » (Vue, réveillé seulement quand une valeur change).

---

### Task 7 : Le résultat à l'écran

**Files:**
- Modify: `src/games/bombs/views/BombsView.vue`
- Test: `src/games/bombs/__tests__/BombsView.spec.ts`

**Interfaces:**
- Consumes: `MatchSummary.outcome`, `Outcome` (tâche 6) ; `ScreenMessage` (composant commun, props `title`, `text`).
- Produces: rien pour les autres tâches.

**À l'écran.** Dans `BombsView.vue`, quand `summary.outcome` n'est pas nul : un bloc `bombs__result` posé par-dessus toute l'image (un voile sombre, à demi transparent), qui contient un `ScreenMessage`. Titre selon l'issue, texte « Nouvelle partie dans un instant… ». Les quatre titres vivent dans la vue :

```ts
/** Le titre affiché pour chaque issue. */
const OUTCOME_TITLES: Record<Outcome, string> = {
  win: 'Victoire !',
  loss: 'Défaite',
  tie: 'Match nul',
  training: 'Entraînement terminé',
}
```

La toile reste dessous, figée ; le lien « Retour à l'accueil » reste au-dessus du voile, cliquable.

- [ ] **Step 1 : Écrire les tests.** Dans `BombsView.spec.ts`, dans « quand la 3D démarre » :

```ts
it.each([
  ['win', 'Victoire !'],
  ['loss', 'Défaite'],
  ['tie', 'Match nul'],
  ['training', 'Entraînement terminé'],
] as const)("issue %s : affiche « %s » par-dessus l'image", async (outcome, title) => {
  mockGame()
  const view = mount(BombsView)

  await sendSummary(summaryWith({ outcome }))

  expect(view.get('.bombs__result').text()).toContain(title)
  expect(view.get('.bombs__result').text()).toContain('Nouvelle partie dans un instant…')
  expect(view.find('canvas').exists()).toBe(true) // l'image reste dessous
})

it("n'affiche aucun résultat tant que la partie dure, et le retire à la partie suivante", async () => {
  mockGame()
  const view = mount(BombsView)

  await sendSummary(summaryWith())
  expect(view.find('.bombs__result').exists()).toBe(false)
  await sendSummary(summaryWith({ outcome: 'tie' }))
  expect(view.find('.bombs__result').exists()).toBe(true)
  await sendSummary(summaryWith())
  expect(view.find('.bombs__result').exists()).toBe(false)
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs/__tests__/BombsView.spec.ts` — Expected : FAIL sur les cinq nouveaux tests (aucun élément `.bombs__result`).

- [ ] **Step 3 : Afficher le résultat dans `BombsView.vue`.**

- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (5 nouveaux tests).

- [ ] **Step 5 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan : se faire exploser → capture de « Entraînement terminé » sur l'image figée, tableau de bord encore lisible ; 3 secondes plus tard le message disparaît, le tableau de bord revient à `3:00`, 1, 2 et 3,5 ; pendant le message, le lien « Retour à l'accueil » fonctionne, et `__ollaga.activeScenes` vaut 0 sur l'accueil.

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Le résultat à l'écran, trois secondes avant la partie suivante`

**À essayer toi-même.** Fais-toi exploser, ou laisse filer le chrono : « Entraînement terminé » s'affiche sur l'image figée, puis une partie neuve démarre, tableau de bord remis à zéro. À juger : les 3 secondes (trop long quand on enchaîne ?), le voile, la lisibilité du message.

**Notion à expliquer :** un fait et son point de vue — la partie connaît *le résultat* (qui a gagné), chaque écran en tire *son issue* (j'ai gagné, j'ai perdu). En réseau, tous les joueurs recevront le même résultat et chacun affichera la sienne.

---

### Task 8 : Des mannequins pour essayer la victoire *(retirable, voir décision 12)*

**Files:**
- Modify: `src/games/bombs/localGame.ts`, `src/games/bombs/rendering/gameScene.ts`
- Test: `src/games/bombs/__tests__/localGame.spec.ts`, `src/games/bombs/rendering/__tests__/gameScene.spec.ts`

**Interfaces:**
- Consumes: le résultat et l'issue (tâches 5 à 7).
- Produces:

```ts
// localGame.ts — le crochet
/**
 * Abandonne la partie en cours et en démarre une neuve ; avec une graine, sur ce terrain-là.
 * Avec `playerCount` (de 2 à 4), des mannequins immobiles occupent les places suivantes : de
 * quoi essayer la fin de partie. Ce nombre est gardé pour les parties d'après.
 */
restart(seed?: number, playerCount?: number): void
```

**Ce qui change.** `localGame.ts` retient le nombre de joueurs (1 au départ) ; la partie neuve qui suit un résultat le garde ; la liste des positions d'avant est recréée à la taille de chaque partie neuve. Les mannequins ne reçoivent aucune commande : pour `advance`, une commande absente vaut « rien ». `gameScene.ts` crée aujourd'hui ses pions une seule fois, d'après les joueurs de la première partie : il en crée désormais quatre, un par place, au casque de la couleur de la place, dans l'ordre des places ; à chaque image il les cache tous, puis montre et place ceux des joueurs en vie de la partie dessinée.

- [ ] **Step 1 : Écrire les tests.** Dans `localGame.spec.ts` :

```ts
it('le crochet lance une partie avec des mannequins immobiles', () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.restart(42, 3)
  expect(hook?.state()).toContain('player 3:')
  expect(hook?.state()).not.toContain('player 4:')

  hook?.advance(30, 'right') // seul le joueur local reçoit la commande
  expect(hook?.state()).toContain('player 2: x=12.00 y=10.00 facing=down')
  expect(hook?.state()).toContain('player 3: x=12.00 y=0.00 facing=down')

  nextFrame(1000)
  const [state, previous] = draw.mock.lastCall ?? []
  expect(state?.players).toHaveLength(3)
  expect(previous).toHaveLength(3)
  expect(previous?.[1]).toEqual({ x: 12, y: 10 })
})

it('la partie neuve garde le nombre de joueurs ; le crochet peut revenir à un seul', () => {
  game = startLocalGame(canvas)
  const hook = window.__ollaga?.game
  hook?.restart(42, 2)
  hook?.advance(1, null, true)
  hook?.advance(150 + 60) // le joueur saute sur sa bombe : le mannequin gagne
  expect(hook?.state()).toContain('result: winner 2')

  let time = 1000
  nextFrame(time)
  for (let i = 0; i < 60; i++) nextFrame((time += 50)) // 180 pas : la partie neuve
  expect(hook?.state()).toContain('tick 0 seed')
  expect(hook?.state()).toContain('player 2:')

  hook?.restart(42, 1)
  expect(hook?.state()).not.toContain('player 2:')
})
```

Dans `gameScene.spec.ts` :

```ts
/** Les cases des pions visibles, sous la forme « x,y », triées. */
function shownPawns(): string[] {
  const pawns = rendered.scene?.children.filter(
    (child): child is Group => child instanceof Group && child.visible,
  )
  return (pawns ?? []).map((pawn) => `${pawn.position.x},${pawn.position.z}`).sort()
}

it("dessine un pion par joueur en vie, même quand leur nombre change d'une partie à l'autre", () => {
  const solo = createMatch({ width: 13, height: 11, slots: [1], ...noBlocks })
  const shown = show(solo)
  expect(shownPawns()).toEqual(['0,0'])

  const three = createMatch({ width: 13, height: 11, slots: [1, 2, 3], ...noBlocks })
  shown.draw(three, three.players, 1)
  expect(shownPawns()).toEqual(['0,0', '12,0', '12,10'])

  shown.draw(solo, solo.players, 1)
  expect(shownPawns()).toEqual(['0,0'])
})
```

- [ ] **Step 2 : Les voir échouer** — Run : `npx vitest run src/games/bombs` — Expected : FAIL sur les trois nouveaux tests (`restart` ignore son second argument ; la scène n'a qu'un pion).

- [ ] **Step 3 : Compléter `localGame.ts` et `gameScene.ts`.**

- [ ] **Step 4 : Les voir passer** — même commande — Expected : PASS (3 nouveaux tests ; « cache le pion d'un joueur éliminé » passe toujours).

- [ ] **Step 5 : Vérifier dans le navigateur.** Avec `ollaga-dev`, onglet au premier plan : `g.restart(42, 4)` → capture, quatre pions aux quatre coins, quatre couleurs de casque ; se faire exploser → « Défaite » ; `g.restart(42, 2); g.advance(10740)` → « Match nul » ; puis `g.restart(42, 2)` et, mannequin éliminé à la bombe, « Victoire ! » (capture) ; la partie neuve qui suit a toujours son mannequin ; `g.restart(42, 1)` → un seul pion.

- [ ] **Step 6 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint` — Expected : sans erreur.

- [ ] **Step 7 : Commit (avec l'accord de l'auteur)** — Message : `Crochet de développement : des mannequins pour essayer la fin de partie`

**À essayer toi-même.** Dans la console : `__ollaga.game.restart(42, 2)`. Un second joueur attend dans le coin opposé, immobile. Creuse jusqu'à lui et fais-le sauter : « Victoire ! ». Fais-toi sauter seul : « Défaite ». Les deux dans la même explosion, ou l'un puis l'autre en moins d'une seconde : « Match nul ». Laisse filer le chrono : « Match nul ». Avec `restart(42, 4)`, un mannequin dans chaque coin : la partie ne se conclut que quand il n'en reste qu'un debout.

**Notion à expliquer :** l'outil d'essai — un bout de code qui n'existe que pour vérifier le jeu, et qu'on tient hors du site en ligne.

---

### Task 9 : Clôture de l'étape

**Files:**
- Modify: `package.json` et `package-lock.json` (version), `README.md`, `CLAUDE.md`

- [ ] **Step 1 : Version 0.4.0** — Run : `npm version 0.4.0 --no-git-tag-version` — Expected : `package.json` et `package-lock.json` affichent `0.4.0` ; aucun commit ni étiquette créé.

- [ ] **Step 2 : Mettre à jour `README.md` et `CLAUDE.md`.** README : la phrase d'état en tête (« Pour l'instant : … ») ; la carte du jeu de bombes (`simulation/powerUps.ts`, `simulation/ending.ts`, `summary.ts`, `components/MatchHud.vue`, et ce que `blast.ts`, `match.ts`, `localGame.ts`, `gameScene.ts`, `useBombsGame.ts` et `BombsView.vue` font en plus) ; « Je veux changer… » (la part de blocs à bonus, la répartition, les plafonds, le gain de vitesse, la durée du chrono, le délai de conclusion, la durée d'affichage du résultat → `simulation/settings.ts` ; formes, couleurs et taille des bonus → en tête de `rendering/gameScene.ts` ; les textes du résultat → `views/BombsView.vue` ; le tableau de bord → `components/MatchHud.vue`) ; glossaire (« Bonus », « Tableau de bord (HUD) », « Délai de conclusion », « Entraînement », « Mannequin ») ; lexique (les mots de la section Vocabulaire). CLAUDE.md : le crochet gagne `restart(42, 2)` (des mannequins immobiles aux autres places) ; les lettres de `state()` (`B`, `R`, `S` : un bloc qui cache un bonus ; en minuscule : un bonus au sol).

- [ ] **Step 3 : Vérifier le site construit** — Run : `npm run build` — Expected : aucun avertissement de taille ; `__ollaga` absent de tous les fichiers de `dist/assets/` ; `WebGLRenderer` absent de `dist/assets/index-*.js`. Puis, avec `ollaga-preview` : `http://localhost:4175/ollaga/#/bombes` affiche le terrain et le tableau de bord, le chrono descend, un bonus se ramasse, le pied de page annonce `v0.4.0`.

- [ ] **Step 4 : Vérifier** — Run : `npx vitest run`, `npm run type-check`, `npm run lint`, `npx prettier --check src/` — Expected : sans erreur.

- [ ] **Step 5 : Commit (avec l'accord de l'auteur)** — Message : `Version 0.4.0 : carte du projet à jour`

- [ ] **Step 6 : Fusion et mise en ligne — ARRÊT, accord explicite de l'auteur** — après la revue de toute la branche : fusion dans `main`, `git push`, puis contrôle en ligne (`https://dioux-ju.github.io/ollaga/` affiche `v0.4.0`, le chrono tourne, un bonus se ramasse, `__ollaga` est absent, `/ollaga/spike-p2p/` répond toujours).

- [ ] **Step 7 : Essai par l'auteur.** Points de sensation de cette étape, chacun réglable en une constante : la part de blocs à bonus (35 %) ; la répartition (40 / 40 / 20) ; le gain de vitesse (0,5) et la vitesse maximale (6) ; les plafonds (8 bombes, portée 8) ; le chrono (3 minutes) ; le délai de conclusion (1 seconde) ; l'affichage du résultat (3 secondes) ; l'arrêt sur image ; formes, couleurs et taille des bonus ; place et lisibilité du tableau de bord et du message de résultat.

---

## Reports, pour les plans suivants

- **Étape 5 (bots).** La règle « plus aucun humain en vie → la partie s'arrête après le même délai, les bots encore debout gagnent » : l'état devra dire qui est un bot ; `checkEnding` gagne un second déclencheur ; `MatchResult.winners` est déjà une liste pour cela. `isTraining` devient « un seul participant, sans bot ». Si les bots tirent au hasard en cours de partie, la position du tirage entre dans l'état (report de l'étape 3). Les mannequins de la tâche 8 disparaissent.
- **Étape 6 (salon), ajouté à l'exécution.** À deux sur la même case au même pas, le bonus va au premier joueur de `state.players`. C'est « la plus petite place » tant que les places sont données dans l'ordre à `createMatch` : le salon devra les donner triées, ou la règle devra être écrite autrement.
- **Étape 6 (salon).** Le retour au salon remplace la partie neuve automatique après `RESULT_DISPLAY_TICKS`. Le compteur (5.6) lit `state.result` et `isTraining`. L'hôte peut interrompre une partie. Le joueur local n'a plus toujours la place 1 : `refreshSummary` prend déjà la place en paramètre. Le résumé gagnera les joueurs et les compteurs (spec 7.2).
- **Étape 7 (réseau).** `hiddenPowerUps` est dans l'état : l'envoyer aux invités livrerait les cachettes à un tricheur. Les invités n'ont besoin que de `powerUps` ; l'hôte peut garder le reste pour lui. `endsIn` et `result` voyagent avec l'état ; chaque machine calcule son résumé avec sa propre place.
- **Étape 10 (donjon).** Les formes des bonus et le texte du tableau de bord sont provisoires ; l'arrêt sur image du résultat pourrait devenir une animation.
- **Étape 11 (sons).** Ramasser, apparaître, conclure : rien dans la simulation ne dit aujourd'hui « ceci vient de se passer pendant ce pas ». Les sons en auront besoin.

## Bilan de l'exécution (10 décembre 2026)

Les neuf tâches sont faites sur la branche `etape-04-bonus-fin-chrono` : 285 tests, version 0.4.0. Toute la branche a été relue par un relecteur neuf : aucun point critique ni important.

### Écarts au plan, décidés en cours de route

- **Tâches 2, 3 et 8.** Trois fichiers touchés sans être listés : `match.ts` et `instances.ts` (des commentaires), `arena.ts` (la constante `SLOTS`, les quatre places dans l'ordre, dont `localGame.ts` et `gameScene.ts` ont besoin tous les deux).
- **Tâche 4.** Pas de tri des joueurs par place au ramassage : voir le report de l'étape 6 ci-dessus.
- **Tâche 6.** `refreshSummary` réécrit ses cinq valeurs dès qu'une diffère, au lieu de n'écrire que celle qui diffère : même comportement, code plus lisible. Le tableau de bord passe sous le lien de retour quand la fenêtre fait moins de 45rem de large, et se resserre sous 30rem.
- **Tâche 7.** Le voile du résultat est placé sous le tableau de bord et le lien, et porte `role="status"`.
- **Tâche 8.** `restart` borne le nombre de joueurs de 1 à 4. « Défaite » a été vérifiée à deux joueurs : à quatre, l'élimination du joueur local ne finit pas la partie.
- **Tâches 6, 7 et 9 : une limite de vérification.** L'onglet du navigateur intégré tournait en arrière-plan, sans images en temps réel. Le chrono, les 3 secondes du résultat et le site construit ont été vérifiés pas à pas (crochet, captures, images défilées à la main), pas à la montre. C'est à l'essai de l'auteur de le confirmer.

### Points mineurs de la relecture, laissés pour plus tard

1. La documentation du crochet (`CLAUDE.md`, `GameHook.restart`) dit « de 2 à 4 » alors que le code accepte de 1 à 4 ; `restart(42, NaN)` dans la console donne une partie sans joueur. Outil de développement seulement.
2. Les tests de fin « éliminés au même pas » et « le survivant meurt pendant le délai » posent `alive = false` à la main. Aucun ne fait passer une vraie double élimination par `eliminatePlayers` puis `checkEnding` dans le même `advance`. Le code est juste ; un test de plus le garderait juste si l'ordre du pas changeait.
3. Dès qu'un bonus est au sol, `placePowerUps` renvoie à chaque image les positions de sa sorte à la carte graphique, même si rien n'a bougé. Quelques kilo-octets, le même mécanisme que pour les blocs, les bombes et les flammes. À revoir à la mesure sur une machine modeste, avant l'étape du donjon.

### Questions que le relecteur a laissées ouvertes, et ce qui a été décidé

- **Petites créations d'objets à chaque pas** (fonctions fléchées de `advance` et de `savePositions`, tableau de commandes) : le code reste tel quel. À mesurer avec le point 3.
- **`powerUpDensity` au-dessus de 1** cache moins de bonus que le nombre calculé : sans effet en jeu, seuls les tests passent cette option.
- **Une flèche tenue pendant l'affichage du résultat** vaut encore dans la partie suivante : le pion part aussitôt. C'est voulu : seule la frappe d'Espace est consommée.
