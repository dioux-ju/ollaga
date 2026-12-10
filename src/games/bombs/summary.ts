// Le résumé d'une partie : le peu que Vue en affiche.
//
// La partie vit dans le monde du temps réel : elle change 60 fois par seconde, et Vue ne la
// surveille jamais. Le tableau de bord, lui, est une page Vue ordinaire. Ce fichier est la
// frontière entre les deux : quelques valeurs recopiées, et un signal « quelque chose a
// changé », pour ne réveiller Vue qu'à ce moment-là. Le chrono, par exemple, ne change qu'une
// fois par seconde.
import type { Slot } from './simulation/arena'
import { isTraining, ticksLeft } from './simulation/ending'
import type { MatchState } from './simulation/match'
import { TICKS_PER_SECOND } from './simulation/settings'

/**
 * Ce que le résultat veut dire pour le joueur local. Le résultat est un fait (« la place 2 a
 * gagné ») ; l'issue est ce fait vu d'un joueur : victoire pour l'un, défaite pour l'autre.
 */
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
export function createSummary(): MatchSummary {
  return { secondsLeft: -1, bombCapacity: 0, range: 0, speed: 0, outcome: null }
}

/**
 * Met le résumé à jour d'après la partie, pour le joueur de cette place.
 * Rend vrai si quelque chose a changé.
 *
 * Appelée à chaque image : elle compare des nombres et ne crée aucun objet.
 */
export function refreshSummary(summary: MatchSummary, state: MatchState, slot: Slot): boolean {
  // Arrondi vers le haut : le chrono affiche « 3:00 » pendant toute la première seconde, et
  // « 0:00 » seulement quand il est vraiment écoulé.
  const secondsLeft = Math.ceil(ticksLeft(state) / TICKS_PER_SECOND)
  const outcome = findOutcome(state, slot)

  let bombCapacity = 0
  let range = 0
  let speed = 0
  for (const player of state.players) {
    if (player.slot !== slot) continue
    bombCapacity = player.bombCapacity
    range = player.range
    speed = player.speed
  }

  if (
    summary.secondsLeft === secondsLeft &&
    summary.bombCapacity === bombCapacity &&
    summary.range === range &&
    summary.speed === speed &&
    summary.outcome === outcome
  ) {
    return false
  }

  summary.secondsLeft = secondsLeft
  summary.bombCapacity = bombCapacity
  summary.range = range
  summary.speed = speed
  summary.outcome = outcome
  return true
}

/** L'issue de la partie pour le joueur de cette place ; null tant qu'elle dure. */
function findOutcome(state: MatchState, slot: Slot): Outcome | null {
  if (state.result === null) return null
  if (isTraining(state)) return 'training'

  const { winners } = state.result
  if (winners.includes(slot)) return 'win'
  return winners.length > 0 ? 'loss' : 'tie'
}
