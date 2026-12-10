// Tests des bots : ce qu'ils décident, et qu'ils y survivent.
import { describe, expect, it } from 'vitest'

import { BLOCK } from '../arena'
import { decideBot, fillBotCommands } from '../bots'
import { advance, createMatch, type Command, type MatchState } from '../match'
import { BASE_SPEED, FLAME_TICKS, FUSE_TICKS, MAX_SPEED, TICK_DURATION } from '../settings'
import { bomb, burnTile, firstPlayer, noBlocks, play, playerOf, setTile } from './helpers'

/** Ce que rend un bot qui ne demande rien. */
const IDLE = { direction: null, bomb: false }

/** Un terrain de 7 × 7 sans bloc, avec un seul joueur : un bot, dans le coin haut gauche. */
const loneBot = (): MatchState =>
  createMatch({ width: 7, height: 7, slots: [1], bots: [1], ...noBlocks })

/** Joue `ticks` pas : les bots décident, les humains ne font rien. */
function letBotsPlay(state: MatchState, ticks: number): void {
  const commands: Command[] = []
  for (let i = 0; i < ticks; i++) {
    fillBotCommands(state, commands)
    advance(state, commands)
  }
}

describe('fillBotCommands', () => {
  /** Un humain à la place 1, deux bots aux places 2 et 3. */
  const withBots = () =>
    createMatch({ width: 5, height: 5, slots: [1, 2, 3], bots: [2, 3], ...noBlocks })

  it('donne sa commande à chaque bot, à son rang, sans toucher à celle des humains', () => {
    const state = withBots()
    const human: Command = { direction: 'right', bomb: true }
    const commands: Command[] = [human]

    fillBotCommands(state, commands)

    expect(commands).toHaveLength(3)
    expect(commands[0]).toBe(human)
    expect(commands[1]).toEqual(decideBot(state, playerOf(state, 2)))
    expect(commands[2]).toEqual(decideBot(state, playerOf(state, 3)))
  })

  it("un bot éliminé ne demande plus rien : sa commande d'avant est effacée", () => {
    const state = withBots()
    const commands: Command[] = []
    commands[1] = { direction: 'left', bomb: true }
    burnTile(state, 4, 4) // le bot de la place 2
    play(state, 1)

    fillBotCommands(state, commands)

    expect(commands[1]).toEqual({ direction: null, bomb: false })
  })
})

describe('decideBot : fuir', () => {
  it('sur une case sûre, sans rien à faire, il ne demande rien', () => {
    const state = loneBot()
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it("sur une case qu'une bombe va toucher, il part vers la case sûre la plus proche", () => {
    const state = loneBot()
    state.bombs.push(bomb(2, 0, 2, 100)) // ses flammes iront jusqu'au coin
    expect(decideBot(state, firstPlayer(state))).toEqual({ direction: 'down', bomb: false })
  })

  it("une case hors de portée n'est pas dangereuse : il n'en bouge pas", () => {
    const state = loneBot()
    state.bombs.push(bomb(3, 0, 2, 100)) // touche (1, 0), pas le coin
    state.bombs.push(bomb(0, 2, 1, 100)) // touche (0, 1), pas le coin
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it('enfermé par une bombe, il ne se jette pas dessus : il reste où il est', () => {
    const state = loneBot()
    setTile(state, 0, 1, BLOCK)
    state.bombs.push(bomb(1, 0, 2, 100))
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it("plutôt que d'entrer dans une flamme, il reste où il est", () => {
    const state = loneBot()
    state.bombs.push(bomb(0, 2, 2, 100)) // touche le coin, et barre le couloir du bas
    state.flames.push({ x: 1, y: 0, ticksLeft: 30 }) // l'autre sortie brûle
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it.each([BASE_SPEED, 5, MAX_SPEED])(
    "à %f cases par seconde, il sort des flammes à venir avant l'explosion, et y survit",
    (speed) => {
      const state = loneBot()
      const bot = firstPlayer(state)
      bot.speed = speed
      bot.x = 2 // debout sur la bombe, comme s'il venait de la poser
      state.bombs.push({ x: 2, y: 0, owner: 1, range: 2, fuse: FUSE_TICKS })

      letBotsPlay(state, FUSE_TICKS + FLAME_TICKS + 1)

      expect(bot.alive).toBe(true)
      expect(state.bombs).toEqual([])
      expect(state.flames).toEqual([])
    },
  )

  it('arrivé sur la case sûre, il se cale en son centre au lieu de rester à cheval', () => {
    const state = loneBot()
    const bot = firstPlayer(state)
    state.bombs.push(bomb(2, 0, 2, 100))

    letBotsPlay(state, 60)

    expect(bot.x).toBe(0)
    expect(Math.abs(bot.y - 1)).toBeLessThan(BASE_SPEED * TICK_DURATION)
    expect(decideBot(state, bot)).toEqual(IDLE)
  })
})
