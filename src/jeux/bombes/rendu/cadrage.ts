// Le cadrage : où placer la caméra pour que tout le terrain tienne à l'écran.
//
// La caméra est fixe : au-dessus du terrain, légèrement penchée pour qu'on voie le relief des
// obstacles. Elle vise le centre du sol. Il reste une inconnue, sa distance : trop près, le
// terrain est coupé ; trop loin, il est minuscule. Ce fichier la calcule.
//
// Repère du rendu : la case (x, y) du terrain est au point (x, 0, y) du monde. Une case mesure
// 1. L'axe Y du monde est la hauteur ; l'axe Z pointe vers le bas de l'écran.
import { MathUtils, type PerspectiveCamera } from 'three'

/** Ouverture de la caméra de bas en haut, en degrés. Petite : peu de déformation sur les bords. */
export const CHAMP_VERTICAL = 40

/** Écart entre l'axe de la caméra et la verticale, en degrés. 0 : une vue exactement de dessus. */
export const INCLINAISON = 25

/** Part de l'image que le terrain peut occuper. Le reste est la marge autour. */
export const MARGE_CADRAGE = 0.92

/** Hauteur du mur d'enceinte, en cases : le plus haut des obstacles à faire tenir dans l'image. */
export const HAUTEUR_MUR = 1

/**
 * Place la caméra pour que le terrain, mur d'enceinte compris, tienne en entier dans l'image.
 *
 * Méthode : on entoure le terrain d'une boîte. Pour chacun de ses huit coins, on calcule de
 * combien la caméra doit reculer pour que ce coin touche tout juste le bord de l'image, une fois
 * pour les bords gauche et droit, une fois pour les bords haut et bas. On garde le plus grand de
 * ces reculs : tous les autres coins sont alors à l'intérieur.
 *
 * @param camera la caméra à placer ; son ouverture (`fov`) est lue, pas modifiée
 * @param largeur nombre de cases jouables en largeur
 * @param hauteur nombre de cases jouables en hauteur
 * @param rapport proportions de l'image : sa largeur divisée par sa hauteur
 */
export function cadrerTerrain(
  camera: PerspectiveCamera,
  largeur: number,
  hauteur: number,
  rapport: number,
): void {
  const inclinaison = MathUtils.degToRad(INCLINAISON)
  const sinus = Math.sin(inclinaison)
  const cosinus = Math.cos(inclinaison)

  // À une distance d devant elle, la caméra voit jusqu'à d × demiHauteur au-dessus de son axe,
  // et d × demiLargeur sur le côté. La marge réduit un peu cette zone.
  const demiHauteur = Math.tan(MathUtils.degToRad(camera.fov) / 2) * MARGE_CADRAGE
  const demiLargeur = demiHauteur * rapport

  // Le point visé : le centre du sol.
  const centreX = (largeur - 1) / 2
  const centreZ = (hauteur - 1) / 2

  let distance = 0
  // La boîte à cadrer déborde d'une case et demie : la demi-case du bord, plus le mur.
  for (const x of [-1.5, largeur + 0.5]) {
    for (const y of [0, HAUTEUR_MUR]) {
      for (const z of [-1.5, hauteur + 0.5]) {
        // Le coin, mesuré depuis le point visé…
        const dx = x - centreX
        const dz = z - centreZ
        // …puis exprimé comme la caméra le voit : à droite, vers le haut de l'image, et vers
        // elle (un coin plus proche de la caméra paraît plus gros : il faut reculer d'autant).
        const aDroite = dx
        const enHaut = y * sinus - dz * cosinus
        const versCamera = y * cosinus + dz * sinus

        distance = Math.max(
          distance,
          versCamera + Math.abs(aDroite) / demiLargeur,
          versCamera + Math.abs(enHaut) / demiHauteur,
        )
      }
    }
  }

  camera.aspect = rapport
  camera.position.set(centreX, distance * cosinus, centreZ + distance * sinus)
  camera.lookAt(centreX, 0, centreZ)
  // La caméra ne recalcule pas ses matrices toute seule : on la laisse à jour.
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
