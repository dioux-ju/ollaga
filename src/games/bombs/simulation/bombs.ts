// Les bombes : la règle de pose, et la mèche.
//
// Une bombe est un objet simple, rangé dans la liste `bombs` de la partie. Sa mèche ne se
// compte pas en secondes mais en pas de simulation : elle raccourcit d'un cran à chaque pas.
// La partie n'a ainsi besoin d'aucune horloge, et la même suite de commandes donne toujours la
// même explosion, au même pas.
import type { Slot } from './arena'
import type { MatchState, Player } from './match'
import { FUSE_TICKS } from './settings'

/** Une bombe posée sur le terrain. */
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
export function bombAt(bombs: ReadonlyArray<Bomb>, x: number, y: number): Bomb | undefined {
  for (const bomb of bombs) {
    if (bomb.x === x && bomb.y === y) return bomb
  }
  return undefined
}

/**
 * Pose une bombe sous le joueur si la règle le permet. Rend vrai si elle est posée.
 *
 * La règle : une seule bombe par case, et pas plus de bombes à lui sur le terrain que son
 * nombre de bombes (`bombCapacity`).
 */
export function placeBomb(state: MatchState, player: Player): boolean {
  // La case d'un joueur est celle où se trouve son centre : sa position arrondie.
  const x = Math.round(player.x)
  const y = Math.round(player.y)

  if (bombAt(state.bombs, x, y) !== undefined) return false

  // On compte ses bombes dans la liste. Il n'y a pas de compteur à tenir à jour à chaque pose
  // et à chaque explosion, donc pas de compteur qui puisse se tromper.
  let placed = 0
  for (const bomb of state.bombs) {
    if (bomb.owner === player.slot) placed += 1
  }
  if (placed >= player.bombCapacity) return false

  state.bombs.push({ x, y, owner: player.slot, range: player.range, fuse: FUSE_TICKS })
  return true
}

/** Raccourcit d'un pas la mèche de chaque bombe. */
export function burnFuses(bombs: ReadonlyArray<Bomb>): void {
  for (const bomb of bombs) bomb.fuse -= 1
}
