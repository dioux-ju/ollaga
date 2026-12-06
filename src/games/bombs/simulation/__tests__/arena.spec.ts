// Tests du terrain : la grille, ses piliers, son mur d'enceinte et les quatre départs.
import { describe, expect, it } from 'vitest'

import { GRID_SIZES } from '../settings'
import { WALL, BLOCK, PILLAR, EMPTY, tileAt, createArena, spawnPoint, isWalkable } from '../arena'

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
