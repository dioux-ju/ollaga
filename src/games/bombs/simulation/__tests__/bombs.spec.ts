// Tests des bombes : la règle de pose, et la mèche qui raccourcit à chaque pas.
import { describe, expect, it } from 'vitest'

import { type Slot } from '../arena'
import { bombAt, burnFuses, placeBomb, type Bomb } from '../bombs'
import { createMatch, type MatchState } from '../match'
import { FUSE_TICKS, STARTING_RANGE } from '../settings'
import { firstPlayer, noBlocks, play } from './helpers'

/** Une partie sur un petit terrain de 5 × 5 : le joueur 1 est en haut à gauche, en (0, 0). */
const open = (slots: Slot[] = [1]): MatchState =>
  createMatch({ width: 5, height: 5, slots, ...noBlocks })

describe('placeBomb', () => {
  it('pose la bombe sur la case du joueur, avec sa portée et une mèche entière', () => {
    const state = open()
    expect(placeBomb(state, firstPlayer(state))).toBe(true)
    expect(state.bombs).toEqual([{ x: 0, y: 0, owner: 1, range: STARTING_RANGE, fuse: FUSE_TICKS }])
    expect(bombAt(state.bombs, 0, 0)).toBe(state.bombs[0])
    expect(bombAt(state.bombs, 1, 0)).toBeUndefined()
  })

  it('à cheval sur deux cases, choisit celle où se trouve le centre du joueur', () => {
    for (const [x, tile] of [
      [0.4, 0],
      [0.6, 1],
    ] as const) {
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
    // Il s'éloigne : à partir de la tâche 8, rester sur sa bombe l'éliminerait.
    play(state, 60, 'right')
    play(state, 90) // pas 151 : la première bombe n'est plus là
    play(state, 1, null, true)
    expect(state.bombs).toHaveLength(1)
  })
})
