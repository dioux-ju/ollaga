// Tests de l'état de la partie : la créer, la faire avancer d'un pas, la décrire en texte.
import { describe, expect, it } from 'vitest'

import { BLOCK } from '../arena'
import { type Direction } from '../movement'
import { advance, createMatch, describeState, type MatchState } from '../match'
import { END_DELAY_TICKS, MAX_SPEED } from '../settings'
import { noBlocks, play, playerOf } from './helpers'

/** La grille classique, sans bloc : les blocs ont leurs propres tests, en fin de fichier. */
const classic = { width: 13, height: 11, ...noBlocks }

describe('createMatch', () => {
  it('pose chaque joueur sur le départ de sa place, tourné vers le bas', () => {
    const state = createMatch({ ...classic, slots: [1, 2] })
    /** Ce que tout joueur a au départ, sa place et sa position mises à part. */
    const start = {
      facing: 'down',
      bombCapacity: 1,
      range: 2,
      speed: 3.5,
      alive: true,
      bot: false,
    }
    expect(state.tick).toBe(0)
    expect(state.players).toEqual([
      { ...start, slot: 1, x: 0, y: 0 },
      { ...start, slot: 2, x: 12, y: 10 },
    ])
    // Aucune bombe n'est posée au début, et rien ne brûle.
    expect(state.bombs).toEqual([])
    expect(state.flames).toEqual([])
  })
})

describe('advance', () => {
  it('fait courir le joueur à 3,5 cases par seconde', () => {
    const state = createMatch({ ...classic, slots: [1] })
    for (let i = 0; i < 60; i++) advance(state, [{ direction: 'right', bomb: false }])
    expect(state.tick).toBe(60)
    expect(state.players[0]).toMatchObject({ y: 0, facing: 'right' })
    expect(state.players[0]?.x).toBeCloseTo(3.5, 6)
  })

  it("l'arrête au bout du couloir", () => {
    const state = createMatch({ ...classic, slots: [1] })
    for (let i = 0; i < 300; i++) advance(state, [{ direction: 'right', bomb: false }])
    expect(state.players[0]?.x).toBe(12)
  })

  it('laisse immobile un joueur sans commande, mais compte le pas', () => {
    const state = createMatch({ ...classic, slots: [1] })
    advance(state, [{ direction: null, bomb: false }])
    advance(state, [])
    expect(state.tick).toBe(2)
    expect(state.players[0]).toMatchObject({ slot: 1, x: 0, y: 0, facing: 'down' })
  })

  it('tourne le joueur vers un obstacle sans le déplacer', () => {
    const state = createMatch({ ...classic, slots: [1] })
    advance(state, [{ direction: 'up', bomb: false }])
    expect(state.players[0]).toMatchObject({ slot: 1, x: 0, y: 0, facing: 'up' })
  })

  it('donne à chaque joueur sa propre commande', () => {
    const state = createMatch({ ...classic, slots: [1, 2] })
    for (let i = 0; i < 60; i++)
      advance(state, [
        { direction: 'right', bomb: false },
        { direction: 'left', bomb: false },
      ])
    expect(state.players[0]?.x).toBeCloseTo(3.5, 6)
    expect(state.players[1]?.x).toBeCloseTo(8.5, 6)
  })

  it('chaque joueur avance à sa propre vitesse', () => {
    const state = createMatch({ ...classic, slots: [1, 2] })
    const fast = state.players[1]
    if (fast) fast.speed = MAX_SPEED
    for (let i = 0; i < 60; i++)
      advance(state, [
        { direction: 'right', bomb: false },
        { direction: 'left', bomb: false },
      ])
    expect(state.players[0]?.x).toBeCloseTo(3.5, 6)
    expect(state.players[1]?.x).toBeCloseTo(6, 6) // parti de 12, à 6 cases par seconde
  })

  it('le joueur sort de sa bombe et ne peut plus y revenir', () => {
    const state = createMatch({ ...classic, slots: [1] })
    advance(state, [{ direction: null, bomb: true }])
    for (let i = 0; i < 20; i++) advance(state, [{ direction: 'right', bomb: false }]) // x ≈ 1,17
    for (let i = 0; i < 40; i++) advance(state, [{ direction: 'left', bomb: false }])
    expect(state.players[0]?.x).toBe(1) // arrêté au centre de la case voisine
    expect(state.bombs).toHaveLength(1) // la bombe est toujours là
  })

  // Une suite de 161 commandes : une bombe au premier pas, puis 30 pas à droite, 20 en bas,
  // 40 à gauche et 70 sans rien. La bombe explose au pas 151 : à la fin, ses flammes brûlent
  // encore. Bombes et flammes font ainsi, elles aussi, l'aller-retour en JSON.
  const SEQUENCE: Array<[number, Direction | null]> = [
    [30, 'right'],
    [20, 'down'],
    [40, 'left'],
    [70, null],
  ]
  function replay(state: MatchState): void {
    advance(state, [{ direction: null, bomb: true }])
    for (const [ticks, direction] of SEQUENCE) {
      for (let i = 0; i < ticks; i++) advance(state, [{ direction, bomb: false }])
    }
  }

  it('rejoue exactement la même partie avec les mêmes commandes', () => {
    const one = createMatch({ ...classic, slots: [1] })
    const other = createMatch({ ...classic, slots: [1] })
    replay(one)
    replay(other)
    expect(JSON.stringify(other)).toBe(JSON.stringify(one))
  })

  it("reprend à l'identique après un aller-retour en JSON", () => {
    const state = createMatch({ ...classic, slots: [1] })
    replay(state)
    const copy = JSON.parse(JSON.stringify(state)) as MatchState
    replay(state)
    replay(copy)
    expect(JSON.stringify(copy)).toBe(JSON.stringify(state))
  })
})

describe('describeState', () => {
  it('dessine le terrain et liste les joueurs', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    expect(describeState(state)).toBe(
      [
        'tick 0 seed 1',
        '1....',
        '.#.#.',
        '.....',
        '.#.#.',
        '.....',
        'player 1: x=0.00 y=0.00 facing=down alive=true bombs=1 range=2 speed=3.5',
      ].join('\n'),
    )
  })

  it('dessine une bombe et la décrit', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    advance(state, [{ direction: null, bomb: true }])
    for (let i = 0; i < 20; i++) advance(state, [{ direction: 'right', bomb: false }])
    expect(describeState(state)).toBe(
      [
        'tick 21 seed 1',
        'o1...',
        '.#.#.',
        '.....',
        '.#.#.',
        '.....',
        'player 1: x=1.17 y=0.00 facing=right alive=true bombs=1 range=2 speed=3.5',
        'bomb 1: x=0 y=0 range=2 fuse=130',
      ].join('\n'),
    )
  })

  it('dessine les blocs et les flammes', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    state.arena.tiles[2] = BLOCK // la case (2, 0)
    state.flames.push({ x: 0, y: 2, ticksLeft: 30 })
    const lines = describeState(state).split('\n')
    expect(lines[1]).toBe('1.+..')
    expect(lines[3]).toBe('*....')
  })

  it('ne dessine plus un joueur éliminé, et le dit sur sa ligne', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    const player = state.players[0]
    if (player) player.alive = false
    const lines = describeState(state).split('\n')
    expect(lines[1]).toBe('.....')
    expect(lines[6]).toBe(
      'player 1: x=0.00 y=0.00 facing=down alive=false bombs=1 range=2 speed=3.5',
    )
  })
})

describe('la fin de partie dans le texte de débogage', () => {
  it('dit où en est la fin de partie', () => {
    const state = createMatch({ ...classic, slots: [1, 2] })
    expect(describeState(state)).not.toContain('ends in')
    playerOf(state, 2).alive = false
    play(state, 1)
    expect(describeState(state)).toContain('ends in 60')
    play(state, END_DELAY_TICKS)
    expect(describeState(state)).toContain('result: winner 1')
    expect(describeState(state)).not.toContain('ends in')
  })

  it('écrit « no winner » quand personne ne gagne', () => {
    const state = createMatch({ ...classic, slots: [1] })
    state.result = { winners: [] }
    expect(describeState(state)).toContain('result: no winner')
  })
})

describe('les bonus dans le texte de débogage', () => {
  it('un bloc qui cache un bonus porte sa lettre en majuscule', () => {
    const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    const grid = describeState(state).split('\n').slice(1, 12).join('')
    expect(grid.match(/[BRS]/g)).toHaveLength(27)
    expect(grid.match(/B/g)).toHaveLength(11)
    expect(grid.match(/\+/g)).toHaveLength(76 - 27)
  })

  it('un bonus au sol porte sa lettre en minuscule', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1], ...noBlocks })
    state.powerUps.push(
      { x: 2, y: 0, kind: 'bomb' },
      { x: 3, y: 0, kind: 'range' },
      { x: 4, y: 0, kind: 'speed' },
    )
    expect(describeState(state).split('\n')[1]).toBe('1.brs')
  })
})

describe('les blocs dans la partie', () => {
  /** Le nombre de blocs sur le terrain d'une partie. */
  const blocksOf = (state: MatchState): number =>
    state.arena.tiles.filter((tile) => tile === BLOCK).length

  it('tire 76 blocs sur la grille classique, et garde la graine', () => {
    const state = createMatch({ width: 13, height: 11, slots: [1], seed: 42 })
    expect(state.seed).toBe(42)
    expect(blocksOf(state)).toBe(76)
    expect(describeState(state)).toContain('tick 0 seed 42')
  })

  it('même graine, même partie ; autre graine, autre terrain', () => {
    const create = (seed: number): MatchState =>
      createMatch({ width: 13, height: 11, slots: [1], seed })
    expect(JSON.stringify(create(42))).toBe(JSON.stringify(create(42)))
    expect(create(43).arena.tiles).not.toEqual(create(42).arena.tiles)
  })

  it.each([
    [1, 'right', 'left', 'down'],
    [2, 'left', 'right', 'up'],
    [3, 'left', 'right', 'down'],
    [4, 'right', 'left', 'up'],
  ] as const)(
    "place %i : on peut poser une première bombe et s'abriter",
    (slot, away, back, shelter) => {
      for (const seed of [1, 2, 3, 4, 5]) {
        const state = createMatch({ width: 13, height: 11, slots: [slot], seed })
        play(state, 18, away) // jusqu'à la case voisine
        play(state, 1, null, true) // la bombe
        play(state, 36, back) // retour au coin
        play(state, 18, shelter) // l'autre case voisine, derrière le coin
        play(state, 160) // l'explosion, puis les flammes
        expect(state.players[0]?.alive).toBe(true)
        expect(state.bombs).toEqual([])
        expect(state.flames).toEqual([])
      }
    },
  )
})

describe('les bots dans la partie', () => {
  /** Un duel sur un terrain nu de 5 × 5 : un humain à la place 1, un bot à la place 2. */
  const withBot = (): MatchState =>
    createMatch({ width: 5, height: 5, slots: [1, 2], bots: [2], ...noBlocks })

  it('sait qui est un bot', () => {
    expect(withBot().players.map((player) => player.bot)).toEqual([false, true])
  })

  it('sans bots annoncés, tout le monde est humain', () => {
    const state = createMatch({ width: 5, height: 5, slots: [1, 2], ...noBlocks })
    expect(state.players.map((player) => player.bot)).toEqual([false, false])
  })

  it('marque les bots dans le texte de débogage, et eux seuls', () => {
    const lines = describeState(withBot()).split('\n')
    expect(lines).toContain(
      'player 1: x=0.00 y=0.00 facing=down alive=true bombs=1 range=2 speed=3.5',
    )
    expect(lines).toContain(
      'player 2: x=4.00 y=4.00 facing=down alive=true bombs=1 range=2 speed=3.5 bot',
    )
  })
})
