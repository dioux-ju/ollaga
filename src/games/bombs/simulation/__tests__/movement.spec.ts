// Tests du déplacement : avancer dans un couloir, buter contre un obstacle, glisser dans un
// couloir quand on tourne un peu trop tôt ou trop tard (l'aide au virage), et buter contre une
// bombe dès qu'on en est sorti.
//
// Terrain d'essai de 5 × 5 cases, piliers en (1,1), (3,1), (1,3) et (3,3) :
//
//      x  0 1 2 3 4
//    y 0  . . . . .
//      1  . # . # .
//      2  . . . . .
//      3  . # . # .
//      4  . . . . .
import { describe, expect, it } from 'vitest'

import { move, type Direction } from '../movement'
import { TICK_DURATION, BASE_SPEED, MAX_SPEED } from '../settings'
import { createArena, isWalkable, type Position } from '../arena'

const arena = createArena(5, 5)

/** Où se trouve un joueur parti de (x, y), après un déplacement sur le terrain d'essai. */
function after(x: number, y: number, direction: Direction, distance: number): Position {
  return move(arena, [], { x, y }, direction, distance)
}

/** La même chose, avec une bombe posée sur le terrain d'essai. */
function afterWith(
  bomb: Position,
  x: number,
  y: number,
  direction: Direction,
  distance: number,
): Position {
  return move(arena, [bomb], { x, y }, direction, distance)
}

describe('en ligne droite', () => {
  it('avance de la distance demandée', () => {
    expect(after(0, 0, 'right', 0.25)).toEqual({ x: 0.25, y: 0 })
    expect(after(0, 0, 'down', 0.25)).toEqual({ x: 0, y: 0.25 })
    expect(after(0.5, 0, 'left', 0.25)).toEqual({ x: 0.25, y: 0 })
    expect(after(0, 0.5, 'up', 0.25)).toEqual({ x: 0, y: 0.25 })
  })

  it("traverse le centre d'une case sans s'y arrêter", () => {
    expect(after(0.9, 0, 'right', 0.25).x).toBeCloseTo(1.15, 9)
  })

  it('ne modifie pas la position reçue', () => {
    const start = { x: 0, y: 0 }
    move(arena, [], start, 'right', 0.25)
    expect(start).toEqual({ x: 0, y: 0 })
  })

  it('ne bouge pas pour une distance nulle ou négative', () => {
    expect(after(0, 0, 'right', 0)).toEqual({ x: 0, y: 0 })
    expect(after(0, 0, 'right', -0.1)).toEqual({ x: 0, y: 0 })
    expect(after(1.8, 0, 'down', -0.1)).toEqual({ x: 1.8, y: 0 })
  })
})

describe('contre un obstacle', () => {
  it('reste sur place face au mur', () => {
    expect(after(0, 0, 'left', 0.25)).toEqual({ x: 0, y: 0 })
    expect(after(0, 0, 'up', 0.25)).toEqual({ x: 0, y: 0 })
  })

  it('reste sur place face à un pilier', () => {
    expect(after(1, 0, 'down', 0.25)).toEqual({ x: 1, y: 0 })
    expect(after(0, 1, 'right', 0.25)).toEqual({ x: 0, y: 1 })
  })

  it("s'arrête exactement au centre de la dernière case libre", () => {
    expect(after(3.9, 0, 'right', 0.25)).toEqual({ x: 4, y: 0 })
  })
})

describe('aide au virage', () => {
  it('fait glisser vers le couloir quand la touche arrive trop tôt', () => {
    const position = after(1.8, 0, 'down', 0.1)
    expect(position.x).toBeCloseTo(1.9, 9)
    expect(position.y).toBe(0)
  })

  it('fait glisser en arrière quand la touche arrive trop tard', () => {
    expect(after(2.3, 0, 'down', 0.1).x).toBeCloseTo(2.2, 9)
  })

  it("marche aussi pour un virage à l'horizontale", () => {
    const position = after(0, 1.8, 'right', 0.1)
    expect(position.x).toBe(0)
    expect(position.y).toBeCloseTo(1.9, 9)
  })

  it("arrive pile dans l'axe, puis tourne dans le même pas", () => {
    const position = after(1.95, 0, 'down', 0.25)
    expect(position.x).toBe(2)
    expect(position.y).toBeCloseTo(0.2, 9)
  })

  it("prend l'autre couloir quand le plus proche est fermé par un pilier", () => {
    expect(after(1.3, 0, 'down', 0.1).x).toBeCloseTo(1.4, 9) // couloir 2, à 0,7 case
  })

  it('choisit le seul couloir ouvert quand le joueur est pile entre deux', () => {
    expect(after(0.5, 0, 'down', 0.1).x).toBeCloseTo(0.4, 9)
    expect(after(1.5, 0, 'down', 0.1).x).toBeCloseTo(1.6, 9)
  })

  it('ne fait rien au-delà de la tolérance', () => {
    expect(after(1.2, 0, 'down', 0.1)).toEqual({ x: 1.2, y: 0 }) // couloir ouvert à 0,8 case
  })

  it("suit la tolérance qu'on lui donne", () => {
    expect(move(arena, [], { x: 1.2, y: 0 }, 'down', 0.1, 1).x).toBeCloseTo(1.3, 9)
  })

  it('ne fait pas glisser vers le mur', () => {
    expect(after(1.5, 0, 'up', 0.1)).toEqual({ x: 1.5, y: 0 })
  })
})

describe('avec une bombe', () => {
  it('laisse le poseur sortir de la case de sa bombe', () => {
    expect(afterWith({ x: 0, y: 0 }, 0, 0, 'right', 0.25)).toEqual({ x: 0.25, y: 0 })
  })

  it("le laisse revenir vers le centre tant qu'il la chevauche", () => {
    expect(afterWith({ x: 0, y: 0 }, 0.5, 0, 'left', 0.25)).toEqual({ x: 0.25, y: 0 })
  })

  it("le bloque dès qu'il en est sorti", () => {
    expect(afterWith({ x: 0, y: 0 }, 1, 0, 'left', 0.25)).toEqual({ x: 1, y: 0 })
  })

  it("arrête un joueur qui arrive, au centre de la case d'avant", () => {
    expect(afterWith({ x: 4, y: 0 }, 2.9, 0, 'right', 0.25)).toEqual({ x: 3, y: 0 })
  })

  it('bloque aussi à la verticale', () => {
    expect(afterWith({ x: 0, y: 2 }, 0, 1, 'down', 0.25)).toEqual({ x: 0, y: 1 })
  })

  it("ferme le couloir pour l'aide au virage", () => {
    // Sans la bombe, le joueur glisserait vers le couloir de la colonne 2.
    expect(afterWith({ x: 2, y: 1 }, 1.8, 0, 'down', 0.1)).toEqual({ x: 1.8, y: 0 })
  })

  it('laisse traverser celui qui était à cheval sur la case au moment de la pose', () => {
    expect(afterWith({ x: 2, y: 0 }, 1.4, 0, 'right', 0.25).x).toBeCloseTo(1.65, 9)
  })

  it('deux bombes enferment un joueur dans son coin', () => {
    const bombs = [
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ]
    expect(move(arena, bombs, { x: 0, y: 0 }, 'right', 0.25)).toEqual({ x: 0, y: 0 })
    expect(move(arena, bombs, { x: 0, y: 0 }, 'down', 0.25)).toEqual({ x: 0, y: 0 })
  })
})

/** Une bombe posée pendant la promenade. */
interface WalkBomb extends Position {
  /** Nombre de pas avant qu'elle disparaisse. */
  fuse: number
  /** Vrai dès que le joueur a cessé de la chevaucher. */
  left: boolean
}

/** Vrai si le joueur chevauche la bombe : il est à moins d'une case de son centre. */
function overlaps(position: Position, bomb: Position): boolean {
  return Math.abs(position.x - bomb.x) < 1 && Math.abs(position.y - bomb.y) < 1
}

/**
 * Promène un joueur pendant 2000 pas sur le terrain classique, parti du coin en haut à gauche,
 * et vérifie à chaque pas qu'il ne triche pas. Les touches sont tirées par un petit générateur à
 * graine : la promenade est toujours la même.
 *
 * @param bombEvery avec un nombre, le joueur pose une bombe sous lui tous les `bombEvery` pas ;
 *   elle disparaît au bout de 150 pas, comme une vraie
 * @param speed la vitesse du joueur, en cases par seconde ; par défaut, celle du départ
 * @returns la distance parcourue en cases, le nombre de pas où une bombe a changé son
 *   déplacement, et parmi eux le nombre de virages refusés
 */
function walk(
  bombEvery?: number,
  speed = BASE_SPEED,
): { distance: number; hindered: number; refusedTurns: number } {
  const bigArena = createArena(13, 11)
  const directions = ['up', 'down', 'left', 'right'] as const
  const distance = speed * TICK_DURATION

  let seed = 12345
  const random = (maximum: number): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (seed >>> 16) % maximum
  }

  const bombs: WalkBomb[] = []
  let position: Position = { x: 0, y: 0 }
  let direction: Direction = 'right'
  let total = 0
  let hindered = 0
  let refusedTurns = 0
  for (let tick = 0; tick < 2000; tick++) {
    // Une nouvelle touche tous les 7 pas : le joueur change d'avis en plein milieu des cases.
    if (tick % 7 === 0) direction = directions[random(4)] ?? 'right'

    // Il pose une bombe sur la case de son centre, comme dans le jeu.
    if (bombEvery !== undefined && tick % bombEvery === 0) {
      const tile = { x: Math.round(position.x), y: Math.round(position.y) }
      if (!bombs.some((bomb) => bomb.x === tile.x && bomb.y === tile.y)) {
        bombs.push({ ...tile, fuse: 150, left: false })
      }
    }

    const next = move(bigArena, bombs, position, direction, distance)

    // 1. Toujours sur une ligne ou une colonne de centres.
    expect(Number.isInteger(next.x) || Number.isInteger(next.y)).toBe(true)
    // 2. Jamais dans un obstacle, jamais hors du terrain.
    expect(isWalkable(bigArena, Math.floor(next.x), Math.floor(next.y))).toBe(true)
    expect(isWalkable(bigArena, Math.ceil(next.x), Math.ceil(next.y))).toBe(true)
    // 3. Jamais plus vite que demandé.
    const travelled = Math.abs(next.x - position.x) + Math.abs(next.y - position.y)
    expect(travelled).toBeLessThanOrEqual(distance + 1e-9)
    // 4. Une bombe qu'il chevauche ne le gêne pas : il se déplace comme si elle n'existait pas.
    const others = bombs.filter((bomb) => !overlaps(position, bomb))
    expect(move(bigArena, others, position, direction, distance)).toEqual(next)
    // 5. Une bombe dont il est sorti lui reste fermée : il ne la chevauche plus jamais.
    expect(bombs.filter((bomb) => bomb.left && overlaps(next, bomb))).toEqual([])
    for (const bomb of bombs) {
      if (!overlaps(next, bomb)) bomb.left = true
    }
    // 6. L'aide au virage ne le fait jamais glisser vers un couloir fermé par une bombe. S'il a
    //    glissé, la case visée est celle qui est devant lui, dans le couloir qu'il rejoint.
    const horizontal = direction === 'left' || direction === 'right'
    const across = horizontal ? position.y : position.x
    const acrossNext = horizontal ? next.y : next.x
    const slid = acrossNext !== across
    const sign = direction === 'right' || direction === 'down' ? 1 : -1
    const corridor = acrossNext > across ? Math.floor(across) + 1 : Math.ceil(across) - 1
    const ahead = (horizontal ? position.x : position.y) + sign
    const target = horizontal ? { x: ahead, y: corridor } : { x: corridor, y: ahead }
    expect(bombs.filter((bomb) => slid && bomb.x === target.x && bomb.y === target.y)).toEqual([])

    // Ce que les bombes ont changé à ce pas : sans elles, il serait allé ailleurs.
    const free = move(bigArena, [], position, direction, distance)
    if (free.x !== next.x || free.y !== next.y) {
      hindered += 1
      if (!Number.isInteger(across)) refusedTurns += 1
    }

    total += travelled
    position = next

    // Les mèches : une bombe disparaît au bout de 150 pas.
    for (let i = bombs.length - 1; i >= 0; i--) {
      const bomb = bombs[i]
      if (bomb && --bomb.fuse <= 0) bombs.splice(i, 1)
    }
  }
  return { distance: total, hindered, refusedTurns }
}

it("ne triche jamais, quelles que soient les touches (2000 pas rejoués à l'identique)", () => {
  expect(walk().distance).toBeGreaterThan(10) // la promenade a vraiment eu lieu
})

it('ne se coince jamais dans ses bombes et ne les retraverse jamais (les mêmes touches, une bombe tous les 40 pas)', () => {
  const { distance, hindered, refusedTurns } = walk(40)
  expect(distance).toBeGreaterThan(10)
  // La promenade a vraiment rencontré ses bombes : de face, et en tournant vers elles.
  expect(hindered).toBeGreaterThan(20)
  expect(refusedTurns).toBeGreaterThan(0)
})

it('ne triche pas davantage à la vitesse maximale (les mêmes touches, 6 cases par seconde, une bombe tous les 40 pas)', () => {
  const { distance, hindered, refusedTurns } = walk(40, MAX_SPEED)
  expect(distance).toBeGreaterThan(10)
  expect(hindered).toBeGreaterThan(20)
  expect(refusedTurns).toBeGreaterThan(0)
})
