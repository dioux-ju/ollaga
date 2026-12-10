// Aides partagées par les tests de la simulation : un terrain d'essai, de quoi y poser une
// bombe, un bloc ou un bonus, retrouver le joueur, jouer quelques pas.
import { BLOCK, type Slot, type Tile } from '../arena'
import { type Bomb } from '../bombs'
import { advance, createMatch, type MatchState, type Player } from '../match'
import { type Direction } from '../movement'
import { type PowerUpKind } from '../powerUps'

/**
 * Les options d'une partie sans aucun bloc. La plupart des tests veulent un terrain nu : ils
 * posent eux-mêmes les blocs dont ils ont besoin.
 */
export const noBlocks = { seed: 1, blockDensity: 0 } as const

/**
 * Le terrain d'essai des explosions : 7 × 7 cases, sans bloc. Son seul joueur est à la place 2,
 * dans le coin bas droit, loin de ce qui se passe en haut à gauche. Il est dessiné en tête de
 * blast.spec.ts.
 */
export const arena7 = (): MatchState =>
  createMatch({ width: 7, height: 7, slots: [2], ...noBlocks })

/** Une bombe prête à exploser (mèche à 0), sauf si on lui en donne une autre. */
export const bomb = (x: number, y: number, range = 2, fuse = 0): Bomb => ({
  x,
  y,
  owner: 2,
  range,
  fuse,
})

/** Change le contenu d'une case. */
export function setTile(state: MatchState, x: number, y: number, tile: Tile): void {
  state.arena.tiles[y * state.arena.width + x] = tile
}

/** Pose sur la case (x, y) un bloc qui cache ce bonus. */
export function hideUnderBlock(state: MatchState, x: number, y: number, kind: PowerUpKind): void {
  setTile(state, x, y, BLOCK)
  state.hiddenPowerUps.push({ x, y, kind })
}

/** Le premier joueur de la partie. */
export function firstPlayer(state: MatchState): Player {
  const player = state.players[0]
  if (!player) throw new Error('pas de joueur')
  return player
}

/** Le joueur de cette place. */
export function playerOf(state: MatchState, slot: Slot): Player {
  const player = state.players.find((candidate) => candidate.slot === slot)
  if (!player) throw new Error(`pas de joueur à la place ${slot}`)
  return player
}

/**
 * Joue `ticks` pas avec cette commande pour le premier joueur.
 *
 * La bombe n'est demandée qu'au premier pas : c'est une pression, pas une touche tenue.
 */
export function play(
  state: MatchState,
  ticks: number,
  direction: Direction | null = null,
  bomb = false,
): void {
  for (let i = 0; i < ticks; i++) advance(state, [{ direction, bomb: bomb && i === 0 }])
}

/**
 * Fait brûler la case (x, y) pendant le prochain pas : le joueur qui s'y trouve est éliminé par
 * les vraies règles, sans qu'un test écrive `alive = false` à la main.
 */
export function burnTile(state: MatchState, x: number, y: number): void {
  // 2 pas restants : la flamme vieillit d'un pas au début du pas suivant, et brûle encore au
  // moment où les joueurs sont jugés.
  state.flames.push({ x, y, ticksLeft: 2 })
}
