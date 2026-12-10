// L'état d'une partie, et la fonction qui la fait avancer d'un pas.
//
// L'état est un objet simple (nombres, chaînes, tableaux) : il se convertit en JSON tel quel,
// ce qui servira à l'envoyer aux invités. Tout ce qui fait la partie est dedans ; rien n'est
// gardé ailleurs. Il n'est jamais réactif : Vue n'a pas à le surveiller 60 fois par seconde.
import { move, type Direction } from './movement'
import { TICK_DURATION, BASE_SPEED, STARTING_BOMB_CAPACITY, STARTING_RANGE } from './settings'
import {
  BLOCK,
  PILLAR,
  tileAt,
  addBlocks,
  createArena,
  spawnPoint,
  type Tile,
  type Slot,
  type Arena,
} from './arena'
import { createRandom } from './random'
import { bombAt, burnFuses, placeBomb, type Bomb } from './bombs'
import { ageFlames, eliminatePlayers, explodeBombs, flameAt, type Flame } from './blast'
import { hidePowerUps, pickUpPowerUp, powerUpAt, type PowerUp, type PowerUpKind } from './powerUps'
import { checkEnding, type MatchResult } from './ending'

/** Un joueur dans la partie. */
export interface Player {
  /** Sa place dans la salle, de 1 à 4 : son coin de départ et la couleur de son casque. */
  slot: Slot
  /** Sa position, en cases. */
  x: number
  y: number
  /** La direction vers laquelle il est tourné. */
  facing: Direction
  /** Le nombre de bombes qu'il peut avoir posées en même temps. */
  bombCapacity: number
  /** La portée de ses bombes, en cases dans chaque direction. */
  range: number
  /** Sa vitesse, en cases par seconde. */
  speed: number
  /** Faux une fois éliminé : il ne bouge plus, ne pose plus, n'est plus dessiné. */
  alive: boolean
  /**
   * Vrai pour un bot : un faux joueur, dont les commandes sont calculées au lieu de venir d'un
   * clavier (voir bots.ts). Les règles d'un pas ne regardent pas ce champ ; seule la fin de
   * partie s'en sert.
   */
  bot: boolean
}

/** Ce qu'un joueur demande pour un pas. */
export interface Command {
  /** La direction où il veut aller, ou rien. */
  direction: Direction | null
  /** Vrai s'il demande à poser une bombe pendant ce pas. */
  bomb: boolean
}

/** Tout ce qu'il faut pour décrire une partie à un instant donné. */
export interface MatchState {
  /** Nombre de pas joués depuis le début : l'horloge de la partie. */
  tick: number
  /**
   * La graine du tirage : avec elle, on retrouve le même terrain. Elle fait partie de l'état
   * pour qu'une partie se désigne par un nombre : un terrain bizarre se signale par sa graine,
   * et se rejoue.
   */
  seed: number
  arena: Arena
  players: Player[]
  /** Les bombes posées qui n'ont pas encore explosé, dans l'ordre de pose. */
  bombs: Bomb[]
  /** Les cases qui brûlent : une flamme par case, au plus. */
  flames: Flame[]
  /**
   * Les bonus qu'on ne voit pas encore : sous un bloc, ou sous les flammes du bloc qui vient
   * d'être détruit.
   */
  hiddenPowerUps: PowerUp[]
  /** Les bonus au sol, qu'on ramasse en marchant dessus. */
  powerUps: PowerUp[]
  /** Pas restants avant de conclure ; null tant qu'il reste plus d'un joueur en vie. */
  endsIn: number | null
  /** Le résultat ; null tant que la partie dure. */
  result: MatchResult | null
}

/**
 * Crée une partie prête à démarrer : le terrain avec ses blocs, les bonus cachés dessous, et
 * chaque joueur sur le départ de sa place.
 *
 * Tout le hasard de la partie vient de la graine : les mêmes options donnent exactement la même
 * partie. Celui qui appelle choisit la graine ; la simulation, elle, ne tire jamais rien au sort
 * d'elle-même.
 */
export function createMatch(options: {
  /** La taille de la grille, en cases jouables. */
  width: number
  height: number
  /** Les places occupées, une par joueur. */
  slots: Slot[]
  /** Parmi elles, les places tenues par un bot ; par défaut, aucune. */
  bots?: Slot[]
  /** La graine du tirage : les blocs, puis les bonus. */
  seed: number
  /** Part des cases éligibles qui reçoivent un bloc ; par défaut, `BLOCK_DENSITY`. */
  blockDensity?: number
  /** Part des blocs qui cachent un bonus ; par défaut, `POWER_UP_DENSITY`. */
  powerUpDensity?: number
}): MatchState {
  const arena = createArena(options.width, options.height)
  // Un seul tirage pour toute la création, dans un ordre fixe : les blocs d'abord, les bonus
  // ensuite. Les bonus ne changent donc rien au terrain d'une graine.
  const random = createRandom(options.seed)
  addBlocks(arena, random, options.blockDensity)
  const hiddenPowerUps = hidePowerUps(arena, random, options.powerUpDensity)
  const players = options.slots.map((slot): Player => {
    const spawn = spawnPoint(arena, slot)
    return {
      slot,
      x: spawn.x,
      y: spawn.y,
      facing: 'down',
      bombCapacity: STARTING_BOMB_CAPACITY,
      range: STARTING_RANGE,
      speed: BASE_SPEED,
      alive: true,
      bot: options.bots?.includes(slot) ?? false,
    }
  })
  return {
    tick: 0,
    seed: options.seed,
    arena,
    players,
    bombs: [],
    flames: [],
    hiddenPowerUps,
    powerUps: [],
    endsIn: null,
    result: null,
  }
}

/**
 * Fait avancer la partie d'un pas. L'état est modifié sur place : on ne recopie pas toute la
 * partie 60 fois par seconde.
 *
 * Un pas se joue toujours dans le même ordre, écrit ci-dessous comme une table des matières.
 * Cet ordre fixe les durées exactes : une bombe posée au pas T explose au pas T + 150, et ses
 * flammes brûlent pendant 30 pas, celui de l'explosion compris.
 *
 * Une partie qui a son résultat est finie : la faire avancer ne change plus rien.
 *
 * @param state la partie à faire avancer
 * @param commands la commande de chaque joueur, dans l'ordre de `state.players` ; une commande
 *   absente vaut « rien »
 */
export function advance(state: MatchState, commands: ReadonlyArray<Command>): void {
  // Une partie finie ne bouge plus : ni les joueurs, ni les mèches, ni le compteur de pas.
  if (state.result) return

  // 1. Les flammes vieillissent ; celles qui s'éteignent disparaissent, et le bonus qui
  //    attendait dessous apparaît.
  ageFlames(state)

  // 2. Les mèches raccourcissent.
  burnFuses(state.bombs)

  // 3. Chaque joueur en vie se tourne, se déplace à sa vitesse, ramasse le bonus de sa case,
  //    puis pose sa bombe s'il l'a demandé. Une bombe posée pendant ce pas garde sa mèche
  //    entière : elle ne raccourcira qu'au pas suivant. Un joueur éliminé ne fait plus rien ; ses
  //    bombes déjà posées restent, et exploseront tant que la partie dure. Les joueurs passent dans l'ordre de la liste :
  //    à deux sur la même case au même pas, le bonus va au premier, celui de la plus petite
  //    place tant que les places sont données dans l'ordre à `createMatch`.
  state.players.forEach((player, index) => {
    if (!player.alive) return

    const command = commands[index]
    const direction = command?.direction ?? null

    if (direction !== null) {
      // Le joueur se tourne vers la direction demandée, même s'il est bloqué.
      player.facing = direction
      // Les bombes posées font obstacle, sauf celle qu'il chevauche encore (voir movement.ts).
      const distance = player.speed * TICK_DURATION
      const position = move(state.arena, state.bombs, player, direction, distance)
      player.x = position.x
      player.y = position.y
    }

    // Même à l'arrêt : un bonus peut apparaître sous ses pieds.
    pickUpPowerUp(state, player)

    if (command?.bomb) placeBomb(state, player)
  })

  // 4. Les bombes dont la mèche est finie explosent, et avec elles toutes celles que leurs
  //    flammes atteignent (voir blast.ts). Leurs flammes détruisent les bonus au sol.
  explodeBombs(state)

  // 5. Les joueurs dont la case brûle sont éliminés. C'est après les déplacements et les
  //    explosions : une flamme née pendant ce pas touche le joueur là où il vient d'arriver.
  eliminatePlayers(state)

  // 6. Le compteur de pas avance.
  state.tick += 1

  // 7. La fin de partie : le délai avant de conclure, le résultat, le chrono (voir ending.ts).
  //    C'est le dernier temps : il juge le pas une fois que tout s'y est passé.
  checkEnding(state)
}

/**
 * Décrit la partie en texte, pour les tests et pour le débogage dans le navigateur.
 *
 * Première ligne : le numéro du pas et la graine. Puis la grille, une ligne par rangée : `.` pour une case
 * libre, `#` pour un pilier, `+` pour un bloc, `o` pour une bombe, `*` pour une flamme, le numéro
 * de sa place là où se tient un joueur en vie. Un bloc qui cache un bonus porte la première
 * lettre de sa sorte en majuscule (`B`, `R`, `S`) à la place du `+` ; un bonus au sol, la même
 * lettre en minuscule. Quand plusieurs choses sont sur la même case, on en voit une seule, dans
 * cet ordre : le joueur, la bombe, la flamme, le bonus au sol, la case. Puis une ligne par
 * joueur, éliminé ou non, avec sa position exacte et ses trois valeurs (nombre de bombes, portée,
 * vitesse), suivies de `bot` si c'en est un, et une ligne par bombe (le chiffre est la place du poseur). Dernière ligne, quand
 * il y a lieu : `ends in 37` pendant le délai avant de conclure (en pas), puis le résultat,
 * `result: winner 1` ou `result: no winner`.
 */
export function describeState(state: MatchState): string {
  const { arena, players, bombs, flames } = state
  const lines = [`tick ${state.tick} seed ${state.seed}`]

  for (let y = 0; y < arena.height; y++) {
    let row = ''
    for (let x = 0; x < arena.width; x++) {
      const player = players.find((p) => p.alive && Math.round(p.x) === x && Math.round(p.y) === y)
      if (player) row += player.slot
      else if (bombAt(bombs, x, y)) row += 'o'
      else if (flameAt(flames, x, y)) row += '*'
      else row += groundSymbol(state, x, y)
    }
    lines.push(row)
  }

  for (const player of players) {
    const x = player.x.toFixed(2)
    const y = player.y.toFixed(2)
    lines.push(
      `player ${player.slot}: x=${x} y=${y} facing=${player.facing} alive=${player.alive}` +
        ` bombs=${player.bombCapacity} range=${player.range} speed=${player.speed}` +
        (player.bot ? ' bot' : ''),
    )
  }

  for (const bomb of bombs) {
    lines.push(`bomb ${bomb.owner}: x=${bomb.x} y=${bomb.y} range=${bomb.range} fuse=${bomb.fuse}`)
  }

  if (state.result) {
    const { winners } = state.result
    lines.push(winners.length > 0 ? `result: winner ${winners.join(' ')}` : 'result: no winner')
  } else if (state.endsIn !== null) {
    lines.push(`ends in ${state.endsIn}`)
  }

  return lines.join('\n')
}

/** La lettre de chaque sorte de bonus dans le texte de débogage. */
const POWER_UP_LETTERS: Record<PowerUpKind, string> = { bomb: 'b', range: 'r', speed: 's' }

/**
 * Le caractère d'une case où il n'y a ni joueur, ni bombe, ni flamme : son bonus s'il y en a
 * un, sinon la case elle-même.
 */
function groundSymbol(state: MatchState, x: number, y: number): string {
  const onGround = powerUpAt(state.powerUps, x, y)
  if (onGround) return POWER_UP_LETTERS[onGround.kind]

  const tile = tileAt(state.arena, x, y)
  const hidden = tile === BLOCK ? powerUpAt(state.hiddenPowerUps, x, y) : undefined
  if (hidden) return POWER_UP_LETTERS[hidden.kind].toUpperCase()

  return tileSymbol(tile)
}

/** Le caractère qui représente une case dans le texte de débogage. */
function tileSymbol(tile: Tile): string {
  if (tile === PILLAR) return '#'
  if (tile === BLOCK) return '+'
  return '.'
}
