// Tests du terrain : la grille, ses piliers, son mur d'enceinte et les quatre départs.
import { describe, expect, it } from 'vitest'

import { TAILLES_GRILLE } from '../reglages'
import { MUR, PILIER, VIDE, caseEn, creerTerrain, departDeLaPlace, estLibre } from '../terrain'

describe('creerTerrain', () => {
  it('range une case par emplacement de la grille', () => {
    expect(creerTerrain(13, 11).cases).toHaveLength(143)
  })

  it('pose un pilier là où les deux coordonnées sont impaires, et rien ailleurs', () => {
    const terrain = creerTerrain(13, 11)
    expect(caseEn(terrain, 1, 1)).toBe(PILIER)
    expect(caseEn(terrain, 11, 9)).toBe(PILIER)
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [2, 2],
      [12, 10],
    ] as const) {
      expect(caseEn(terrain, x, y)).toBe(VIDE)
    }
  })

  it.each([
    ['petite', 20],
    ['classique', 30],
    ['grande', 42],
  ] as const)('grille %s : %i piliers', (taille, attendu) => {
    const { largeur, hauteur } = TAILLES_GRILLE[taille]
    const piliers = creerTerrain(largeur, hauteur).cases.filter((c) => c === PILIER)
    expect(piliers).toHaveLength(attendu)
  })

  it('refuse une largeur ou une hauteur paire', () => {
    expect(() => creerTerrain(12, 11)).toThrow(RangeError)
    expect(() => creerTerrain(13, 10)).toThrow(RangeError)
  })
})

describe('caseEn et estLibre', () => {
  const terrain = creerTerrain(13, 11)

  it('répondent « mur » pour tout ce qui est hors de la grille', () => {
    for (const [x, y] of [
      [-1, 0],
      [13, 0],
      [0, -1],
      [0, 11],
    ] as const) {
      expect(caseEn(terrain, x, y)).toBe(MUR)
      expect(estLibre(terrain, x, y)).toBe(false)
    }
  })

  it('ne laissent passer que les cases vides', () => {
    expect(estLibre(terrain, 0, 0)).toBe(true)
    expect(estLibre(terrain, 1, 1)).toBe(false)
  })
})

describe('departDeLaPlace', () => {
  it('met chaque place dans son coin', () => {
    const terrain = creerTerrain(13, 11)
    expect(departDeLaPlace(terrain, 1)).toEqual({ x: 0, y: 0 })
    expect(departDeLaPlace(terrain, 2)).toEqual({ x: 12, y: 10 })
    expect(departDeLaPlace(terrain, 3)).toEqual({ x: 12, y: 0 })
    expect(departDeLaPlace(terrain, 4)).toEqual({ x: 0, y: 10 })
  })
})
