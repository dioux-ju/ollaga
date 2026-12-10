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
    expect(summary).toEqual({
      secondsLeft: 180,
      bombCapacity: 1,
      range: 2,
      speed: 3.5,
      outcome: null,
    })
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
