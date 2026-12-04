// Tests du cadrage : la caméra doit montrer tout le terrain, mur d'enceinte compris, quelles
// que soient la taille de la grille et la forme de la fenêtre.
//
// Three.js sait projeter un point du monde sur l'écran sans rien dessiner. Le résultat va de -1
// à 1 dans chaque direction : -1 est le bord gauche (ou bas) de l'image, 1 le bord droit (ou
// haut). Au-delà, le point est hors de l'image.
import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import { TAILLES_GRILLE } from '../../simulation/reglages'
import { CHAMP_VERTICAL, HAUTEUR_MUR, MARGE_CADRAGE, cadrerTerrain } from '../cadrage'

/** Jusqu'où va le terrain à l'écran : 1 = il touche un bord, plus de 1 = il dépasse. */
function etendue(camera: PerspectiveCamera, largeur: number, hauteur: number): number {
  let maximum = 0
  for (const x of [-1.5, largeur + 0.5]) {
    for (const y of [0, HAUTEUR_MUR]) {
      for (const z of [-1.5, hauteur + 0.5]) {
        const coin = new Vector3(x, y, z).project(camera)
        maximum = Math.max(maximum, Math.abs(coin.x), Math.abs(coin.y))
      }
    }
  }
  return maximum
}

describe.each(Object.values(TAILLES_GRILLE))(
  'grille $largeur × $hauteur',
  ({ largeur, hauteur }) => {
    // Des fenêtres ordinaires, et des extrêmes : un téléphone tenu debout (9/21), un écran très
    // large (32/9), et au-delà des deux côtés (0,2 et 6).
    it.each([0.2, 9 / 21, 0.5, 1, 16 / 9, 3, 32 / 9, 6])(
      'tient en entier dans une fenêtre de proportions %f',
      (rapport) => {
        const camera = new PerspectiveCamera(CHAMP_VERTICAL, 1, 1, 1000)
        cadrerTerrain(camera, largeur, hauteur, rapport)
        expect(camera.aspect).toBe(rapport)
        // Ni coupé (plus de 1), ni perdu au loin (bien moins que la marge).
        expect(etendue(camera, largeur, hauteur)).toBeCloseTo(MARGE_CADRAGE, 6)
      },
    )
  },
)

it("regarde le terrain de dessus, penchée vers le bas de l'écran", () => {
  const camera = new PerspectiveCamera(CHAMP_VERTICAL, 1, 1, 1000)
  cadrerTerrain(camera, 13, 11, 16 / 9)
  expect(camera.position.x).toBeCloseTo(6, 6) // au milieu de la largeur
  expect(camera.position.y).toBeGreaterThan(0) // au-dessus du sol
  expect(camera.position.z).toBeGreaterThan(5) // en retrait du centre, côté bas de l'écran
})
