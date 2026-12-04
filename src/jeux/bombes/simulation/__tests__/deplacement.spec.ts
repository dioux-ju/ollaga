// Tests du déplacement : avancer dans un couloir, buter contre un obstacle, et glisser dans un
// couloir quand on tourne un peu trop tôt ou trop tard (l'aide au virage).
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

import { deplacer, type Direction } from '../deplacement'
import { DUREE_PAS, VITESSE_BASE } from '../reglages'
import { creerTerrain, estLibre, type Position } from '../terrain'

const terrain = creerTerrain(5, 5)

/** Où se trouve un joueur parti de (x, y), après un déplacement sur le terrain d'essai. */
function apres(x: number, y: number, direction: Direction, distance: number): Position {
  return deplacer(terrain, { x, y }, direction, distance)
}

describe('en ligne droite', () => {
  it('avance de la distance demandée', () => {
    expect(apres(0, 0, 'droite', 0.25)).toEqual({ x: 0.25, y: 0 })
    expect(apres(0, 0, 'bas', 0.25)).toEqual({ x: 0, y: 0.25 })
    expect(apres(0.5, 0, 'gauche', 0.25)).toEqual({ x: 0.25, y: 0 })
    expect(apres(0, 0.5, 'haut', 0.25)).toEqual({ x: 0, y: 0.25 })
  })

  it("traverse le centre d'une case sans s'y arrêter", () => {
    expect(apres(0.9, 0, 'droite', 0.25).x).toBeCloseTo(1.15, 9)
  })

  it('ne modifie pas la position reçue', () => {
    const depart = { x: 0, y: 0 }
    deplacer(terrain, depart, 'droite', 0.25)
    expect(depart).toEqual({ x: 0, y: 0 })
  })

  it('ne bouge pas pour une distance nulle ou négative', () => {
    expect(apres(0, 0, 'droite', 0)).toEqual({ x: 0, y: 0 })
    expect(apres(0, 0, 'droite', -0.1)).toEqual({ x: 0, y: 0 })
    expect(apres(1.8, 0, 'bas', -0.1)).toEqual({ x: 1.8, y: 0 })
  })
})

describe('contre un obstacle', () => {
  it('reste sur place face au mur', () => {
    expect(apres(0, 0, 'gauche', 0.25)).toEqual({ x: 0, y: 0 })
    expect(apres(0, 0, 'haut', 0.25)).toEqual({ x: 0, y: 0 })
  })

  it('reste sur place face à un pilier', () => {
    expect(apres(1, 0, 'bas', 0.25)).toEqual({ x: 1, y: 0 })
    expect(apres(0, 1, 'droite', 0.25)).toEqual({ x: 0, y: 1 })
  })

  it("s'arrête exactement au centre de la dernière case libre", () => {
    expect(apres(3.9, 0, 'droite', 0.25)).toEqual({ x: 4, y: 0 })
  })
})

describe('aide au virage', () => {
  it('fait glisser vers le couloir quand la touche arrive trop tôt', () => {
    const position = apres(1.8, 0, 'bas', 0.1)
    expect(position.x).toBeCloseTo(1.9, 9)
    expect(position.y).toBe(0)
  })

  it('fait glisser en arrière quand la touche arrive trop tard', () => {
    expect(apres(2.3, 0, 'bas', 0.1).x).toBeCloseTo(2.2, 9)
  })

  it("marche aussi pour un virage à l'horizontale", () => {
    const position = apres(0, 1.8, 'droite', 0.1)
    expect(position.x).toBe(0)
    expect(position.y).toBeCloseTo(1.9, 9)
  })

  it("arrive pile dans l'axe, puis tourne dans le même pas", () => {
    const position = apres(1.95, 0, 'bas', 0.25)
    expect(position.x).toBe(2)
    expect(position.y).toBeCloseTo(0.2, 9)
  })

  it("prend l'autre couloir quand le plus proche est fermé par un pilier", () => {
    expect(apres(1.3, 0, 'bas', 0.1).x).toBeCloseTo(1.4, 9) // couloir 2, à 0,7 case
  })

  it('choisit le seul couloir ouvert quand le joueur est pile entre deux', () => {
    expect(apres(0.5, 0, 'bas', 0.1).x).toBeCloseTo(0.4, 9)
    expect(apres(1.5, 0, 'bas', 0.1).x).toBeCloseTo(1.6, 9)
  })

  it('ne fait rien au-delà de la tolérance', () => {
    expect(apres(1.2, 0, 'bas', 0.1)).toEqual({ x: 1.2, y: 0 }) // couloir ouvert à 0,8 case
  })

  it("suit la tolérance qu'on lui donne", () => {
    expect(deplacer(terrain, { x: 1.2, y: 0 }, 'bas', 0.1, 1).x).toBeCloseTo(1.3, 9)
  })

  it('ne fait pas glisser vers le mur', () => {
    expect(apres(1.5, 0, 'haut', 0.1)).toEqual({ x: 1.5, y: 0 })
  })
})

it("ne triche jamais, quelles que soient les touches (2000 pas rejoués à l'identique)", () => {
  const grandTerrain = creerTerrain(13, 11)
  const directions = ['haut', 'bas', 'gauche', 'droite'] as const
  const distance = VITESSE_BASE * DUREE_PAS

  // Petit générateur à graine : le test rejoue toujours la même promenade.
  let graine = 12345
  const tirer = (maximum: number): number => {
    graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0
    return (graine >>> 16) % maximum
  }

  let position: Position = { x: 0, y: 0 }
  let direction: Direction = 'droite'
  let total = 0
  for (let pas = 0; pas < 2000; pas++) {
    // Une nouvelle touche tous les 7 pas : le joueur change d'avis en plein milieu des cases.
    if (pas % 7 === 0) direction = directions[tirer(4)] ?? 'droite'
    const suivante = deplacer(grandTerrain, position, direction, distance)

    // 1. Toujours sur une ligne ou une colonne de centres.
    expect(Number.isInteger(suivante.x) || Number.isInteger(suivante.y)).toBe(true)
    // 2. Jamais dans un obstacle, jamais hors du terrain.
    expect(estLibre(grandTerrain, Math.floor(suivante.x), Math.floor(suivante.y))).toBe(true)
    expect(estLibre(grandTerrain, Math.ceil(suivante.x), Math.ceil(suivante.y))).toBe(true)
    // 3. Jamais plus vite que demandé.
    const parcouru = Math.abs(suivante.x - position.x) + Math.abs(suivante.y - position.y)
    expect(parcouru).toBeLessThanOrEqual(distance + 1e-9)

    total += parcouru
    position = suivante
  }

  expect(total).toBeGreaterThan(10) // la promenade a vraiment eu lieu
})
