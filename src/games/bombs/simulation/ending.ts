// La fin d'une partie : quand elle s'arrête, et qui la gagne.
//
// Une partie passe par trois moments. Elle est d'abord en cours. Quand il ne reste qu'un joueur
// en vie, ou aucun, elle est « jouée » : le sort en est jeté, mais on attend encore une seconde
// avant de conclure. Ce délai laisse une explosion en cours finir son œuvre : un survivant pris
// dans les flammes pendant cette seconde ne gagne pas. Enfin elle a son résultat, et plus rien
// ne bouge.
//
// Avec des bots, une partie est jouée aussi quand plus aucun humain n'est en vie, même s'il
// reste plusieurs bots : personne ne veut regarder des bots jouer entre eux. Le même délai
// court, et les bots encore debout à la fin gagnent ensemble. C'est le seul endroit des règles
// qui distingue un bot d'un humain.
//
// Le chrono est l'autre façon de finir : à zéro, la partie est nulle, quel que soit le nombre de
// joueurs en vie.
import type { Slot } from './arena'
import type { MatchState } from './match'
import { END_DELAY_TICKS, MATCH_TICKS } from './settings'

/** Le résultat d'une partie finie. */
export interface MatchResult {
  /** Les places des vainqueurs ; vide pour un nul ou un entraînement. */
  winners: Slot[]
}

/**
 * Vrai pour une partie à un seul joueur : un entraînement, sans vainqueur.
 *
 * Que ce joueur soit un humain ou un bot : un bot seul sur le terrain n'existe pas pour un
 * joueur, mais c'est ainsi que les tests vérifient qu'un bot sait survivre.
 */
export function isTraining(state: MatchState): boolean {
  return state.players.length === 1
}

/** Pas restants au chrono ; 0 quand il est écoulé. */
export function ticksLeft(state: MatchState): number {
  return Math.max(0, MATCH_TICKS - state.tick)
}

/**
 * Regarde si la partie est finie, et note son résultat. C'est le dernier temps d'un pas : tout
 * ce qui pouvait éliminer un joueur pendant ce pas a déjà eu lieu.
 *
 * Le délai démarre au pas où la partie devient jouée, et ne repart jamais : si le dernier
 * joueur est éliminé pendant le délai, la conclusion tombe à la même date, sans vainqueur.
 * Quand le délai et le chrono tombent au même pas, c'est le délai qui parle : le survivant gagne.
 */
export function checkEnding(state: MatchState): void {
  if (state.endsIn !== null) {
    state.endsIn -= 1
  } else if (isPlayed(state)) {
    state.endsIn = END_DELAY_TICKS
  }

  if (state.endsIn === 0) {
    state.result = { winners: findWinners(state) }
    return
  }

  if (state.tick >= MATCH_TICKS) state.result = { winners: [] }
}

/**
 * Vrai quand le sort de la partie est jeté : il reste au plus un joueur en vie, ou plus aucun
 * humain en vie. Un entraînement, lui, dure tant que son seul joueur est en vie.
 */
function isPlayed(state: MatchState): boolean {
  if (isTraining(state)) return countAlive(state) === 0
  return countAlive(state) <= 1 || !hasLivingHuman(state)
}

/**
 * Les places des vainqueurs : tous les joueurs encore en vie quand le délai finit, dans l'ordre
 * de la liste. Aucun dans un entraînement.
 *
 * La règle tient en une phrase parce que le délai ne démarre que dans deux cas : il reste au
 * plus un joueur (le dernier debout gagne, ou personne), ou il ne reste que des bots (ils
 * gagnent ensemble).
 */
function findWinners(state: MatchState): Slot[] {
  if (isTraining(state)) return []
  const winners: Slot[] = []
  for (const player of state.players) {
    if (player.alive) winners.push(player.slot)
  }
  return winners
}

/** Vrai s'il reste au moins un humain en vie. */
function hasLivingHuman(state: MatchState): boolean {
  for (const player of state.players) {
    if (player.alive && !player.bot) return true
  }
  return false
}

/** Le nombre de joueurs en vie. */
function countAlive(state: MatchState): number {
  let count = 0
  for (const player of state.players) {
    if (player.alive) count += 1
  }
  return count
}
