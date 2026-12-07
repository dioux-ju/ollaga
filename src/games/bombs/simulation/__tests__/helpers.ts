// Aides partagées par les tests de la simulation : retrouver le joueur, jouer quelques pas.
import { advance, type MatchState, type Player } from '../match'
import { type Direction } from '../movement'

/**
 * Les options d'une partie sans aucun bloc. La plupart des tests veulent un terrain nu : ils
 * posent eux-mêmes les blocs dont ils ont besoin.
 */
export const noBlocks = { seed: 1, blockDensity: 0 } as const

/** Le premier joueur de la partie. */
export function firstPlayer(state: MatchState): Player {
  const player = state.players[0]
  if (!player) throw new Error('pas de joueur')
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
