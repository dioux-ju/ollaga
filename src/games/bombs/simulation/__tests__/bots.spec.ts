// Tests des bots : ce qu'ils décident, et qu'ils y survivent.
import { describe, expect, it } from 'vitest'

import { decideBot, fillBotCommands } from '../bots'
import { createMatch, type Command } from '../match'
import { burnTile, noBlocks, play, playerOf } from './helpers'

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
