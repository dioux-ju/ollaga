// Tests de l'explosion : la croix de flammes, ce qui l'arrête, les blocs qu'elle détruit, la
// réaction en chaîne, les joueurs qu'elle élimine, et sa place dans un pas de la partie.
//
// Terrain d'essai de 7 × 7 cases. Le seul joueur est à la place 2, dans le coin bas droit, loin
// des explosions :
//
//      x  0 1 2 3 4 5 6
//    y 0  . . . . . . .
//      1  . # . # . # .
//      2  . . . . . . .
//      3  . # . # . # .
//      4  . . . . . . .
//      5  . # . # . # .
//      6  . . . . . . 2
import { describe, expect, it } from 'vitest'

import { FLAME_TICKS, GRID_SIZES } from '../settings'
import { eliminatePlayers, explodeBombs, flameAt, forEachBlastTile } from '../blast'
import { BLOCK, EMPTY, tileAt } from '../arena'
import { advance, createMatch, describeState, type MatchState } from '../match'
import { arena7, bomb, firstPlayer, noBlocks, play, setTile } from './helpers'

/** La grille dessinée par `describeState`, sans le reste. */
function grid(state: MatchState): string[] {
  return describeState(state)
    .split('\n')
    .slice(1, 1 + state.arena.height)
}

describe('explodeBombs', () => {
  it('part en croix, sur la portée de la bombe', () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2))
    explodeBombs(state)
    expect(grid(state)).toEqual([
      '..*....',
      '.#*#.#.',
      '*****..',
      '.#*#.#.',
      '..*....',
      '.#.#.#.',
      '......2',
    ])
    expect(state.bombs).toEqual([])
    expect(state.flames.every((flame) => flame.ticksLeft === FLAME_TICKS)).toBe(true)
  })

  it("va plus loin avec une portée plus grande, jusqu'au mur", () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2, 3))
    explodeBombs(state)
    expect(grid(state)).toEqual([
      '..*....',
      '.#*#.#.',
      '******.',
      '.#*#.#.',
      '..*....',
      '.#*#.#.',
      '......2',
    ])
  })

  it("un pilier l'arrête", () => {
    const state = arena7()
    state.bombs.push(bomb(1, 0))
    explodeBombs(state)
    expect(grid(state).slice(0, 2)).toEqual(['****...', '.#.#.#.'])
  })

  it("un bloc l'arrête, et il est détruit", () => {
    const state = arena7()
    setTile(state, 4, 2, BLOCK)
    state.bombs.push(bomb(2, 2, 3))
    explodeBombs(state)
    expect(tileAt(state.arena, 4, 2)).toBe(EMPTY)
    expect(flameAt(state.flames, 4, 2)).toBeDefined() // la case du bloc brûle
    expect(flameAt(state.flames, 5, 2)).toBeUndefined() // rien au-delà
  })

  it('un bloc protège le bloc qui est derrière lui', () => {
    const state = arena7()
    setTile(state, 3, 2, BLOCK)
    setTile(state, 4, 2, BLOCK)
    state.bombs.push(bomb(2, 2, 3))
    explodeBombs(state)
    expect(tileAt(state.arena, 3, 2)).toBe(EMPTY)
    expect(tileAt(state.arena, 4, 2)).toBe(BLOCK)
  })

  it('un bloc arrête toutes les explosions du même pas', () => {
    const state = arena7()
    setTile(state, 4, 2, BLOCK)
    setTile(state, 5, 2, BLOCK)
    // La première bombe détruit le bloc (4, 2) par le haut ; la seconde y bute quand même.
    state.bombs.push(bomb(4, 0), bomb(2, 2, 3))
    explodeBombs(state)
    expect(tileAt(state.arena, 4, 2)).toBe(EMPTY)
    expect(tileAt(state.arena, 5, 2)).toBe(BLOCK)
  })

  it('une case qui brûle déjà repart pour une durée entière, sans flamme en double', () => {
    const state = arena7()
    state.flames.push({ x: 2, y: 2, ticksLeft: 5 })
    state.bombs.push(bomb(2, 0))
    explodeBombs(state)
    expect(state.flames.filter((flame) => flame.x === 2 && flame.y === 2)).toEqual([
      { x: 2, y: 2, ticksLeft: FLAME_TICKS },
    ])
  })

  it("laisse tranquille une bombe hors d'atteinte dont la mèche n'est pas finie", () => {
    const state = arena7()
    state.bombs.push(bomb(0, 0), bomb(6, 0, 2, 3))
    explodeBombs(state)
    expect(state.bombs).toEqual([bomb(6, 0, 2, 3)])
  })
})

describe('réaction en chaîne', () => {
  it('une bombe touchée explose aussitôt, bien avant la fin de sa mèche', () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2), bomb(4, 2, 2, 100))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(grid(state)).toEqual([
      '..*.*..',
      '.#*#*#.',
      '*******',
      '.#*#*#.',
      '..*.*..',
      '.#.#.#.',
      '......2',
    ])
  })

  it('se propage de bombe en bombe', () => {
    const state = arena7()
    state.bombs.push(bomb(0, 0), bomb(2, 0, 2, 100), bomb(4, 0, 2, 100))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(grid(state).slice(0, 3)).toEqual(['*******', '*#*#*#.', '*.*.*..'])
  })

  it("la flamme traverse la bombe qu'elle déclenche", () => {
    const state = arena7()
    state.bombs.push(bomb(0, 0, 4), bomb(2, 0, 1, 100))
    explodeBombs(state)
    expect(state.bombs).toEqual([]) // la seconde est bien partie
    expect(flameAt(state.flames, 4, 0)).toBeDefined() // la seconde, seule, s'arrêterait en (3, 0)
  })

  it("deux bombes qui se touchent n'explosent qu'une fois chacune", () => {
    const state = arena7()
    // La première déclenche la seconde, dont la flamme revient sur la case de la première.
    state.bombs.push(bomb(2, 2), bomb(3, 2, 2, 100))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(state.flames).toHaveLength(10) // dix cases, aucune en double
  })

  it('une bombe posée sur une case qui brûle explose au même pas', () => {
    const state = arena7()
    state.flames.push({ x: 2, y: 2, ticksLeft: 10 })
    state.bombs.push(bomb(2, 2, 2, 150))
    explodeBombs(state)
    expect(state.bombs).toEqual([])
    expect(state.flames).toHaveLength(9)
    expect(flameAt(state.flames, 2, 2)?.ticksLeft).toBe(FLAME_TICKS)
  })
})

describe('dans une partie', () => {
  it("l'explosion arrive exactement 150 pas après la pose", () => {
    const state = createMatch({ width: 7, height: 7, slots: [1], ...noBlocks })
    advance(state, [{ direction: null, bomb: true }]) // pas 1
    for (let i = 0; i < 149; i++) advance(state, []) // pas 150
    expect(state.flames).toEqual([])
    advance(state, []) // pas 151
    expect(state.bombs).toEqual([])
    expect(flameAt(state.flames, 0, 0)).toBeDefined()
  })

  it("les flammes brûlent 30 pas, puis s'éteignent", () => {
    const state = arena7()
    state.bombs.push(bomb(2, 2, 2, 1))
    advance(state, []) // la mèche tombe à 0 : explosion
    expect(state.flames).toHaveLength(9)
    for (let i = 0; i < 29; i++) advance(state, [])
    expect(state.flames).toHaveLength(9) // trentième pas de flammes
    advance(state, [])
    expect(state.flames).toEqual([])
  })
})

describe('eliminatePlayers', () => {
  /** Une partie dont le seul joueur est posé en (x, y). */
  const withPlayerAt = (x: number, y: number): MatchState => {
    const state = createMatch({ width: 7, height: 7, slots: [1], ...noBlocks })
    Object.assign(firstPlayer(state), { x, y })
    return state
  }

  it('élimine le joueur dont la case brûle', () => {
    const state = withPlayerAt(2, 2)
    state.flames.push({ x: 2, y: 2, ticksLeft: 30 })
    eliminatePlayers(state)
    expect(firstPlayer(state).alive).toBe(false)
  })

  it('épargne le joueur de la case voisine', () => {
    const state = withPlayerAt(3, 2)
    state.flames.push({ x: 2, y: 2, ticksLeft: 30 })
    eliminatePlayers(state)
    expect(firstPlayer(state).alive).toBe(true)
  })

  it('à cheval sur deux cases, seul compte le centre du joueur', () => {
    for (const [x, alive] of [
      [1.49, true],
      [1.5, false],
    ] as const) {
      const state = withPlayerAt(x, 0)
      state.flames.push({ x: 2, y: 0, ticksLeft: 30 })
      eliminatePlayers(state)
      expect(firstPlayer(state).alive).toBe(alive)
    }
  })
})

describe("l'élimination dans une partie", () => {
  it('le poseur resté sur sa bombe est éliminé par elle', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1], ...noBlocks })
    play(state, 1, null, true)
    play(state, 149)
    expect(firstPlayer(state).alive).toBe(true)
    play(state, 1)
    expect(firstPlayer(state).alive).toBe(false)
  })

  it("celui qui s'abrite derrière le coin survit", () => {
    const state = createMatch({ width: 13, height: 11, slots: [1], ...noBlocks })
    play(state, 18, 'right') // jusqu'à la case voisine
    play(state, 1, null, true) // pas 19 : la bombe, en (1, 0)
    play(state, 36, 'left') // retour au coin
    play(state, 18, 'down') // à l'abri en (0, 1) : le pilier (1, 1) coupe la flamme
    play(state, 96) // pas 169 : l'explosion
    expect(flameAt(state.flames, 0, 0)).toBeDefined()
    expect(firstPlayer(state).alive).toBe(true)
    play(state, 31)
    expect(state.flames).toEqual([])
    expect(firstPlayer(state).alive).toBe(true)
  })

  it('un joueur éliminé ne bouge plus et ne pose plus', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1], ...noBlocks })
    firstPlayer(state).alive = false
    advance(state, [{ direction: 'right', bomb: true }])
    expect(firstPlayer(state)).toMatchObject({ x: 0, y: 0, facing: 'down' })
    expect(state.bombs).toEqual([])
  })

  it("les bombes d'un joueur éliminé explosent quand même", () => {
    // À trois : la partie continue après cette élimination. Seul, elle serait conclue, donc
    // figée, avant l'explosion.
    const state = createMatch({ width: 7, height: 7, slots: [1, 2, 3], ...noBlocks })
    play(state, 1, null, true)
    firstPlayer(state).alive = false
    play(state, 150)
    expect(state.bombs).toEqual([])
    expect(state.flames.length).toBeGreaterThan(0)
  })

  it('une flamme encore chaude élimine celui qui y entre', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1], ...noBlocks })
    state.flames.push({ x: 2, y: 0, ticksLeft: 30 })
    play(state, 25, 'right') // x ≈ 1,46 : encore dans la case 1
    expect(firstPlayer(state).alive).toBe(true)
    play(state, 1, 'right') // x ≈ 1,52 : son centre entre dans la case 2, qui brûle encore 4 pas
    expect(firstPlayer(state).alive).toBe(false)
  })

  it('une flamme éteinte ne fait plus rien', () => {
    const state = createMatch({ width: 7, height: 7, slots: [1], ...noBlocks })
    state.flames.push({ x: 2, y: 0, ticksLeft: 20 }) // éteinte au pas 20
    play(state, 26, 'right')
    expect(firstPlayer(state).alive).toBe(true)
  })
})

describe("les cases d'une explosion, sans la faire exploser", () => {
  /** Les cases que toucherait une bombe posée là, sous la forme « x,y », triées. */
  function blastTiles(state: MatchState, x: number, y: number, range: number): string[] {
    const tiles: string[] = []
    forEachBlastTile(state.arena, x, y, range, (tileX, tileY) => tiles.push(`${tileX},${tileY}`))
    return tiles.sort()
  }

  it('la case de la bombe, puis un bras par direction, arrêté par le mur et les piliers', () => {
    // En (2, 0) : le mur est juste au-dessus ; en dessous, (2, 1) et (2, 2) sont libres.
    expect(blastTiles(arena7(), 2, 0, 2)).toEqual(['0,0', '1,0', '2,0', '2,1', '2,2', '3,0', '4,0'])
  })

  it('un bloc arrête le bras, et sa case est comptée', () => {
    const state = arena7()
    setTile(state, 3, 0, BLOCK)
    expect(blastTiles(state, 2, 0, 2)).toEqual(['0,0', '1,0', '2,0', '2,1', '2,2', '3,0'])
  })

  it('dit ce que contient chaque case touchée', () => {
    const state = arena7()
    setTile(state, 3, 0, BLOCK)
    const blocks: string[] = []
    forEachBlastTile(state.arena, 2, 0, 2, (x, y, tile) => {
      if (tile === BLOCK) blocks.push(`${x},${y}`)
    })
    expect(blocks).toEqual(['3,0'])
  })

  it.each([1, 2, 3, 4, 5])(
    'graine %i : annonce exactement les flammes de la vraie explosion',
    (seed) => {
      const state = createMatch({ ...GRID_SIZES.classic, slots: [2], seed })
      const announced = blastTiles(state, 0, 0, 4)
      state.bombs.push(bomb(0, 0, 4))
      explodeBombs(state)
      expect(state.flames.map((flame) => `${flame.x},${flame.y}`).sort()).toEqual(announced)
    },
  )
})
