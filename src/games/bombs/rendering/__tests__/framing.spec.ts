// Tests du cadrage : la caméra doit montrer tout le terrain, mur d'enceinte compris, quelles
// que soient la taille de la grille et la forme de la fenêtre.
//
// Three.js sait projeter un point du monde sur l'écran sans rien dessiner. Le résultat va de -1
// à 1 dans chaque direction : -1 est le bord gauche (ou bas) de l'image, 1 le bord droit (ou
// haut). Au-delà, le point est hors de l'image.
import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import { GRID_SIZES } from '../../simulation/settings'
import { VERTICAL_FOV, WALL_HEIGHT, FRAMING_MARGIN, frameArena } from '../framing'

/** Jusqu'où va le terrain à l'écran : 1 = il touche un bord, plus de 1 = il dépasse. */
function extent(camera: PerspectiveCamera, width: number, height: number): number {
  let maximum = 0
  for (const x of [-1.5, width + 0.5]) {
    for (const y of [0, WALL_HEIGHT]) {
      for (const z of [-1.5, height + 0.5]) {
        const corner = new Vector3(x, y, z).project(camera)
        maximum = Math.max(maximum, Math.abs(corner.x), Math.abs(corner.y))
      }
    }
  }
  return maximum
}

describe.each(Object.values(GRID_SIZES))('grille $width × $height', ({ width, height }) => {
  // Des fenêtres ordinaires, et des extrêmes : un téléphone tenu debout (9/21), un écran très
  // large (32/9), et au-delà des deux côtés (0,2 et 6).
  it.each([0.2, 9 / 21, 0.5, 1, 16 / 9, 3, 32 / 9, 6])(
    'tient en entier dans une fenêtre de proportions %f',
    (aspect) => {
      const camera = new PerspectiveCamera(VERTICAL_FOV, 1, 1, 1000)
      frameArena(camera, width, height, aspect)
      expect(camera.aspect).toBe(aspect)
      // Ni coupé (plus de 1), ni perdu au loin (bien moins que la marge).
      expect(extent(camera, width, height)).toBeCloseTo(FRAMING_MARGIN, 6)
    },
  )
})

it("regarde le terrain de dessus, penchée vers le bas de l'écran", () => {
  const camera = new PerspectiveCamera(VERTICAL_FOV, 1, 1, 1000)
  frameArena(camera, 13, 11, 16 / 9)
  expect(camera.position.x).toBeCloseTo(6, 6) // au milieu de la largeur
  expect(camera.position.y).toBeGreaterThan(0) // au-dessus du sol
  expect(camera.position.z).toBeGreaterThan(5) // en retrait du centre, côté bas de l'écran
})
