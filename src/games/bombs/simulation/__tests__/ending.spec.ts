// Tests de la fin de partie : le délai avant de conclure, le vainqueur, le nul, l'entraînement,
// le chrono.
import { describe, expect, it } from 'vitest'

import { isTraining, ticksLeft } from '../ending'
import { createMatch, type MatchState } from '../match'
import { END_DELAY_TICKS, FUSE_TICKS, MATCH_TICKS } from '../settings'
import { burnTile, firstPlayer, noBlocks, play, playerOf } from './helpers'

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

describe('avec des bots', () => {
  // Sur un terrain de 5 × 5 : la place 1 est en (0, 0), la place 2 en (4, 4), la place 3 en
  // (4, 0). Les éliminations passent par de vraies flammes (`burnTile`).

  /** Un humain à la place 1, deux bots aux places 2 et 3. */
  const withBots = (): MatchState =>
    createMatch({ width: 5, height: 5, slots: [1, 2, 3], bots: [2, 3], ...noBlocks })
  /** Un humain à la place 1, un bot à la place 2. */
  const botDuel = (): MatchState =>
    createMatch({ width: 5, height: 5, slots: [1, 2], bots: [2], ...noBlocks })

  it("plus aucun humain en vie : la partie s'arrête après le délai, les bots debout gagnent ensemble", () => {
    const state = withBots()
    burnTile(state, 0, 0) // le seul humain
    play(state, 1)
    expect(playerOf(state, 1).alive).toBe(false)
    expect(state.endsIn).toBe(END_DELAY_TICKS)

    play(state, END_DELAY_TICKS - 1)
    expect(state.result).toBeNull()
    play(state, 1)
    expect(state.result).toEqual({ winners: [2, 3] })
  })

  it('un bot qui tombe pendant le délai ne gagne pas', () => {
    const state = withBots()
    burnTile(state, 0, 0)
    play(state, 1)
    burnTile(state, 4, 0) // le bot de la place 3
    play(state, END_DELAY_TICKS)
    expect(state.result).toEqual({ winners: [2] })
  })

  it("tant qu'un humain et un autre joueur sont en vie, la partie continue", () => {
    const state = withBots()
    burnTile(state, 4, 0) // un bot tombe : il reste l'humain et un bot
    play(state, 100)
    expect(playerOf(state, 3).alive).toBe(false)
    expect(state.endsIn).toBeNull()
    expect(state.result).toBeNull()
  })

  it('le dernier debout gagne, bot ou humain', () => {
    const lost = botDuel()
    burnTile(lost, 0, 0)
    play(lost, 1 + END_DELAY_TICKS)
    expect(lost.result).toEqual({ winners: [2] })

    const won = botDuel()
    burnTile(won, 4, 4)
    play(won, 1 + END_DELAY_TICKS)
    expect(won.result).toEqual({ winners: [1] })
  })

  it('un humain et un bot éliminés au même pas : nul', () => {
    const state = botDuel()
    burnTile(state, 0, 0)
    burnTile(state, 4, 4)
    play(state, 1 + END_DELAY_TICKS)
    expect(state.players.map((player) => player.alive)).toEqual([false, false])
    expect(state.result).toEqual({ winners: [] })
  })

  it("un bot seul sur le terrain : un entraînement, qui dure tant qu'il est en vie", () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], bots: [1], ...noBlocks })
    play(state, 100)
    expect(isTraining(state)).toBe(true)
    expect(state.endsIn).toBeNull()
    expect(state.result).toBeNull()
  })

  it("des bots sans aucun humain : la partie s'arrête dès le délai passé", () => {
    const state = createMatch({ width: 5, height: 5, slots: [1, 2], bots: [1, 2], ...noBlocks })
    play(state, END_DELAY_TICKS)
    expect(state.result).toBeNull()
    play(state, 1)
    expect(state.result).toEqual({ winners: [1, 2] })
  })
})
