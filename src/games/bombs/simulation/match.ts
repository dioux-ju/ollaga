// L'état d'une partie, et la fonction qui la fait avancer d'un pas.
//
// L'état est un objet simple (nombres, chaînes, tableaux) : il se convertit en JSON tel quel,
// ce qui servira à l'envoyer aux invités. Tout ce qui fait la partie est dedans ; rien n'est
// gardé ailleurs. Il n'est jamais réactif : Vue n'a pas à le surveiller 60 fois par seconde.
import { move, type Direction } from './movement'
import { TICK_DURATION, BASE_SPEED, STARTING_BOMB_CAPACITY, STARTING_RANGE } from './settings'
import { PILLAR, tileAt, createArena, spawnPoint, type Slot, type Arena } from './arena'
import { bombAt, burnFuses, placeBomb, type Bomb } from './bombs'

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
  arena: Arena
  players: Player[]
  /** Les bombes posées qui n'ont pas encore explosé, dans l'ordre de pose. */
  bombs: Bomb[]
}

/** Distance que parcourt un joueur en un pas, en cases. */
const DISTANCE_PER_TICK = BASE_SPEED * TICK_DURATION

/**
 * Crée une partie prête à démarrer : le terrain, et chaque joueur sur le départ de sa place.
 *
 * @param options la taille de la grille, et les places occupées (une par joueur)
 */
export function createMatch(options: { width: number; height: number; slots: Slot[] }): MatchState {
  const arena = createArena(options.width, options.height)
  const players = options.slots.map((slot): Player => {
    const spawn = spawnPoint(arena, slot)
    return {
      slot,
      x: spawn.x,
      y: spawn.y,
      facing: 'down',
      bombCapacity: STARTING_BOMB_CAPACITY,
      range: STARTING_RANGE,
    }
  })
  return { tick: 0, arena, players, bombs: [] }
}

/**
 * Fait avancer la partie d'un pas. L'état est modifié sur place : on ne recopie pas toute la
 * partie 60 fois par seconde.
 *
 * Un pas se joue toujours dans le même ordre, écrit ci-dessous comme une table des matières.
 * Cet ordre fixe la durée exacte de la mèche : une bombe posée au pas T disparaît au pas T + 150.
 *
 * @param state la partie à faire avancer
 * @param commands la commande de chaque joueur, dans l'ordre de `state.players` ; une commande
 *   absente vaut « rien »
 */
export function advance(state: MatchState, commands: ReadonlyArray<Command>): void {
  // 1. Les mèches raccourcissent.
  burnFuses(state.bombs)

  // 2. Chaque joueur se tourne, se déplace, puis pose sa bombe s'il l'a demandé. Une bombe
  //    posée pendant ce pas garde sa mèche entière : elle ne raccourcira qu'au pas suivant.
  state.players.forEach((player, index) => {
    const command = commands[index]
    const direction = command?.direction ?? null

    if (direction !== null) {
      // Le joueur se tourne vers la direction demandée, même s'il est bloqué.
      player.facing = direction
      // Les bombes posées font obstacle, sauf celle qu'il chevauche encore (voir movement.ts).
      const position = move(state.arena, state.bombs, player, direction, DISTANCE_PER_TICK)
      player.x = position.x
      player.y = position.y
    }

    if (command?.bomb) placeBomb(state, player)
  })

  // 3. Provisoire : une bombe dont la mèche est finie disparaît. L'explosion prendra sa place.
  //    On parcourt la liste à l'envers : retirer un élément ne décale pas ceux qui restent à voir.
  for (let i = state.bombs.length - 1; i >= 0; i--) {
    const bomb = state.bombs[i]
    if (bomb !== undefined && bomb.fuse <= 0) state.bombs.splice(i, 1)
  }

  // 4. Le compteur de pas avance.
  state.tick += 1
}

/**
 * Décrit la partie en texte, pour les tests et pour le débogage dans le navigateur.
 *
 * Première ligne : le numéro du pas. Puis la grille, une ligne par rangée : `.` pour une case
 * libre, `#` pour un pilier, `o` pour une bombe, le numéro de sa place là où se tient un joueur.
 * Quand un joueur et une bombe sont sur la même case, on voit le joueur. Puis une ligne par
 * joueur, avec sa position exacte, et une ligne par bombe (le chiffre est la place du poseur).
 */
export function describeState(state: MatchState): string {
  const { arena, players, bombs } = state
  const lines = [`tick ${state.tick}`]

  for (let y = 0; y < arena.height; y++) {
    let row = ''
    for (let x = 0; x < arena.width; x++) {
      const player = players.find((p) => Math.round(p.x) === x && Math.round(p.y) === y)
      if (player) row += player.slot
      else if (bombAt(bombs, x, y)) row += 'o'
      else row += tileAt(arena, x, y) === PILLAR ? '#' : '.'
    }
    lines.push(row)
  }

  for (const player of players) {
    const x = player.x.toFixed(2)
    const y = player.y.toFixed(2)
    lines.push(`player ${player.slot}: x=${x} y=${y} facing=${player.facing}`)
  }

  for (const bomb of bombs) {
    lines.push(`bomb ${bomb.owner}: x=${bomb.x} y=${bomb.y} range=${bomb.range} fuse=${bomb.fuse}`)
  }

  return lines.join('\n')
}
