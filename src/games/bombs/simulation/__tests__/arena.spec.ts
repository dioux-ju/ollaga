// Tests du terrain : la grille, ses piliers, son mur d'enceinte, les quatre départs, et le
// tirage des blocs cassables.
import { describe, expect, it } from 'vitest'

import { GRID_SIZES } from '../settings'
import { createRandom } from '../random'
import {
  WALL,
  BLOCK,
  PILLAR,
  EMPTY,
  tileAt,
  createArena,
  spawnPoint,
  isWalkable,
  isInSpawnZone,
  addBlocks,
  type Arena,
} from '../arena'

describe('createArena', () => {
  it('range une case par emplacement de la grille', () => {
    expect(createArena(13, 11).tiles).toHaveLength(143)
  })

  it('pose un pilier là où les deux coordonnées sont impaires, et rien ailleurs', () => {
    const arena = createArena(13, 11)
    expect(tileAt(arena, 1, 1)).toBe(PILLAR)
    expect(tileAt(arena, 11, 9)).toBe(PILLAR)
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [2, 2],
      [12, 10],
    ] as const) {
      expect(tileAt(arena, x, y)).toBe(EMPTY)
    }
  })

  it.each([
    ['small', 20],
    ['classic', 30],
    ['large', 42],
  ] as const)('grille %s : %i piliers', (size, expected) => {
    const { width, height } = GRID_SIZES[size]
    const pillars = createArena(width, height).tiles.filter((tile) => tile === PILLAR)
    expect(pillars).toHaveLength(expected)
  })

  it('refuse une largeur ou une hauteur paire', () => {
    expect(() => createArena(12, 11)).toThrow(RangeError)
    expect(() => createArena(13, 10)).toThrow(RangeError)
  })
})

describe('tileAt et isWalkable', () => {
  const arena = createArena(13, 11)

  it('répondent « mur » pour tout ce qui est hors de la grille', () => {
    for (const [x, y] of [
      [-1, 0],
      [13, 0],
      [0, -1],
      [0, 11],
    ] as const) {
      expect(tileAt(arena, x, y)).toBe(WALL)
      expect(isWalkable(arena, x, y)).toBe(false)
    }
  })

  it('ne laissent passer que les cases vides', () => {
    expect(isWalkable(arena, 0, 0)).toBe(true)
    expect(isWalkable(arena, 1, 1)).toBe(false)
  })

  it("un bloc n'est pas une case libre", () => {
    const withBlock = createArena(13, 11)
    withBlock.tiles[2] = BLOCK // la case (2, 0)
    expect(tileAt(withBlock, 2, 0)).toBe(BLOCK)
    expect(isWalkable(withBlock, 2, 0)).toBe(false)
  })
})

describe('spawnPoint', () => {
  it('met chaque place dans son coin', () => {
    const arena = createArena(13, 11)
    expect(spawnPoint(arena, 1)).toEqual({ x: 0, y: 0 })
    expect(spawnPoint(arena, 2)).toEqual({ x: 12, y: 10 })
    expect(spawnPoint(arena, 3)).toEqual({ x: 12, y: 0 })
    expect(spawnPoint(arena, 4)).toEqual({ x: 0, y: 10 })
  })
})

describe('isInSpawnZone', () => {
  const arena = createArena(13, 11)

  it('couvre chaque départ et ses deux cases voisines', () => {
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [12, 0],
      [11, 0],
      [12, 1],
      [0, 10],
      [1, 10],
      [0, 9],
      [12, 10],
      [11, 10],
      [12, 9],
    ] as const) {
      expect(isInSpawnZone(arena, x, y)).toBe(true)
    }
  })

  it("s'arrête là", () => {
    for (const [x, y] of [
      [2, 0],
      [0, 2],
      [1, 1],
      [6, 5],
      [10, 10],
    ] as const) {
      expect(isInSpawnZone(arena, x, y)).toBe(false)
    }
  })
})

describe('addBlocks', () => {
  /** Le nombre de blocs posés sur un terrain. */
  const blocksOf = (arena: Arena): number => arena.tiles.filter((tile) => tile === BLOCK).length

  /** Un terrain classique dont les blocs sont tirés avec cette graine. */
  const withBlocks = (seed: number, density?: number): Arena => {
    const arena = createArena(13, 11)
    addBlocks(arena, createRandom(seed), density)
    return arena
  }

  it.each([
    ['small', 50],
    ['classic', 76],
    ['large', 106],
  ] as const)('grille %s : %i blocs', (size, expected) => {
    const { width, height } = GRID_SIZES[size]
    const arena = createArena(width, height)
    addBlocks(arena, createRandom(1))
    expect(blocksOf(arena)).toBe(expected)
  })

  it('ne touche ni aux piliers ni aux zones de départ, quelle que soit la graine', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const arena = withBlocks(seed)
      expect(arena.tiles.filter((tile) => tile === PILLAR)).toHaveLength(30)
      // Les douze cases des quatre zones de départ : toutes sont restées vides.
      const inSpawnZones = arena.tiles.filter((_, index) =>
        isInSpawnZone(arena, index % arena.width, Math.floor(index / arena.width)),
      )
      expect(inSpawnZones).toEqual(Array.from({ length: 12 }, () => EMPTY))
    }
  })

  it('même graine, même terrain', () => {
    expect(withBlocks(42).tiles).toEqual(withBlocks(42).tiles)
  })

  it('une autre graine donne un autre terrain', () => {
    expect(withBlocks(43).tiles).not.toEqual(withBlocks(42).tiles)
  })

  it("suit la densité qu'on lui donne", () => {
    expect(blocksOf(withBlocks(1, 0))).toBe(0)
    expect(blocksOf(withBlocks(1, 1))).toBe(101) // toutes les cases éligibles
  })
})
