// Tests des bots : ce qu'ils décident, et qu'ils y survivent.
import { describe, expect, it } from 'vitest'

import { BLOCK, EMPTY, tileAt } from '../arena'
import { decideBot, fillBotCommands } from '../bots'
import { advance, createMatch, type Command, type MatchState } from '../match'
import {
  BASE_SPEED,
  FLAME_TICKS,
  FUSE_TICKS,
  GRID_SIZES,
  MATCH_TICKS,
  MAX_RANGE,
  MAX_SPEED,
  TICK_DURATION,
  TICKS_PER_SECOND,
} from '../settings'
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

describe('decideBot : creuser', () => {
  /** Le terrain du bot seul, avec un bloc sur la rangée du haut, à quatre cases de lui. */
  function withBlock(): MatchState {
    const state = loneBot()
    setTile(state, 4, 0, BLOCK)
    return state
  }

  it('il marche vers la case la plus proche qui touche un bloc', () => {
    const state = withBlock()
    expect(decideBot(state, firstPlayer(state))).toEqual({ direction: 'right', bomb: false })
  })

  it('arrivé à côté du bloc, il pose sa bombe', () => {
    const state = withBlock()
    firstPlayer(state).x = 3
    expect(decideBot(state, firstPlayer(state))).toEqual({ direction: null, bomb: true })
  })

  it("enfermé entre deux blocs, il ne pose pas : il n'aurait nulle part où s'abriter", () => {
    const state = loneBot()
    setTile(state, 1, 0, BLOCK)
    setTile(state, 0, 1, BLOCK)
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it('un abri trop loin pour la mèche ne compte pas', () => {
    // La rangée du haut de la grille classique, fermée par des blocs : un couloir de 13 cases
    // sans sortie. Le bot est à un bout, à la place 3.
    const state = createMatch({ ...GRID_SIZES.classic, slots: [3], bots: [3], ...noBlocks })
    for (const x of [0, 2, 4, 6, 8, 10, 12]) setTile(state, x, 1, BLOCK)
    const bot = firstPlayer(state)

    bot.range = MAX_RANGE // ses flammes rempliraient huit cases du couloir : l'abri est à neuf
    expect(decideBot(state, bot)).toEqual(IDLE)

    bot.range = 2 // l'abri est à trois cases : il a le temps
    expect(decideBot(state, bot)).toEqual({ direction: null, bomb: true })
  })

  it("une bombe à la fois : tant que la sienne n'a pas explosé, il attend", () => {
    const state = withBlock()
    state.bombs.push({ x: 6, y: 6, owner: 1, range: 1, fuse: 100 }) // la sienne, loin de tout
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it("la bombe d'un autre ne l'empêche pas d'avancer", () => {
    const state = withBlock()
    state.bombs.push(bomb(6, 6, 1, 100)) // celle de la place 2, loin de tout
    expect(decideBot(state, firstPlayer(state))).toEqual({ direction: 'right', bomb: false })
  })

  it('il ne met pas le pied sur une case dangereuse pour rejoindre un bloc : il attend', () => {
    const state = withBlock()
    // Ses flammes couperont la rangée du haut et la colonne de gauche.
    state.bombs.push(bomb(2, 2, 2, 100))
    expect(decideBot(state, firstPlayer(state))).toEqual(IDLE)
  })

  it('il casse le bloc sans y laisser la vie', () => {
    const state = withBlock()
    letBotsPlay(state, 400)
    expect(tileAt(state.arena, 4, 0)).toBe(EMPTY)
    expect(firstPlayer(state).alive).toBe(true)
  })
})

describe('le critère de la spec : un bot seul survit deux minutes', () => {
  const TWO_MINUTES = 2 * 60 * TICKS_PER_SECOND

  /** Le nombre de blocs encore debout. */
  const countBlocks = (state: MatchState): number =>
    state.arena.tiles.filter((tile) => tile === BLOCK).length

  it.each(Array.from({ length: 20 }, (_, index) => index + 1))(
    'graine %i : il est en vie, et il a creusé',
    (seed) => {
      const state = createMatch({ ...GRID_SIZES.classic, slots: [1], bots: [1], seed })
      const blocks = countBlocks(state)

      letBotsPlay(state, TWO_MINUTES)

      expect(firstPlayer(state).alive).toBe(true)
      // Un bot qui ne ferait rien survivrait aussi : celui-ci doit avoir travaillé.
      expect(blocks - countBlocks(state)).toBeGreaterThanOrEqual(10)
    },
  )

  it.each([1, 2, 3])('graine %i, vitesse et portée au maximum : il survit', (seed) => {
    const state = createMatch({ ...GRID_SIZES.classic, slots: [1], bots: [1], seed })
    Object.assign(firstPlayer(state), { speed: MAX_SPEED, range: MAX_RANGE })

    letBotsPlay(state, TWO_MINUTES)

    expect(firstPlayer(state).alive).toBe(true)
  })
})

describe('des bots ensemble', () => {
  it.each([1, 2, 3, 4, 5])(
    'graine %i : trois bots et un joueur immobile, la partie va à son terme',
    (seed) => {
      const state = createMatch({
        ...GRID_SIZES.classic,
        slots: [1, 2, 3, 4],
        bots: [2, 3, 4],
        seed,
      })
      letBotsPlay(state, MATCH_TICKS)
      expect(state.result).not.toBeNull()
    },
  )
})
