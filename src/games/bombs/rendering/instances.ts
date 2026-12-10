// Les copies d'une même forme : dessiner beaucoup d'objets identiques en un seul ordre.
//
// Chaque objet de la scène coûte un « ordre de dessin » envoyé à la carte graphique, et c'est
// surtout le nombre d'ordres qui pèse. Three.js sait dessiner d'un coup toutes les copies d'une
// forme (`InstancedMesh`) : on lui donne la forme une fois, et la place de chaque copie.
//
// Il y a deux sortes de copies dans le jeu :
// - les copies fixes, posées une fois pour toutes (le sol, les piliers, le mur) ;
// - les copies changeantes, dont le nombre et la place suivent la partie (les blocs, les
//   bombes, les flammes, les bonus).
import { type BufferGeometry, DynamicDrawUsage, InstancedMesh, type Material, Matrix4 } from 'three'

import type { Position } from '../simulation/arena'

/**
 * Une matrice dit où poser une copie, et à quelle taille. Celle-ci sert de brouillon : on la
 * réécrit pour chaque copie au lieu d'en créer une nouvelle à chaque image.
 */
const placement = new Matrix4()

/**
 * Pose la même forme sur plusieurs cases, une fois pour toutes (sol, piliers, mur).
 *
 * Avec un objet par case, le terrain demanderait plus de deux cents ordres de dessin ; avec des
 * copies groupées, trois suffisent.
 */
export function createInstances(
  geometry: BufferGeometry,
  material: Material,
  tiles: ReadonlyArray<Position>,
): InstancedMesh {
  const instances = new InstancedMesh(geometry, material, tiles.length)
  tiles.forEach((position, index) => {
    instances.setMatrixAt(index, placement.makeTranslation(position.x, 0, position.y))
  })
  return instances
}

/**
 * Prépare des copies dont le nombre et la place changent en cours de partie.
 * Aucune n'est affichée au départ : voir `placeInstances`.
 *
 * @param capacity le nombre maximal de copies affichées en même temps
 */
export function createDynamicInstances(
  geometry: BufferGeometry,
  material: Material,
  capacity: number,
): InstancedMesh {
  // La place est réservée pour `capacity` copies, mais on n'en affiche aucune pour l'instant.
  const instances = new InstancedMesh(geometry, material, capacity)
  instances.count = 0

  // On prévient la carte graphique que ces positions seront souvent réécrites : elle range
  // alors ces données là où les remplacer coûte le moins.
  instances.instanceMatrix.setUsage(DynamicDrawUsage)

  // Le tri de visibilité : avant de dessiner un objet, Three.js vérifie qu'il est dans le champ
  // de la caméra, d'après la zone qu'il occupe. Pour des copies, il calcule cette zone une seule
  // fois, puis la garde : des copies qui se sont déplacées depuis finiraient par ne plus être
  // dessinées. Ici la caméra voit toujours tout le terrain, donc on dessine toujours.
  instances.frustumCulled = false

  return instances
}

/**
 * Replace les copies sur ces cases et n'affiche que celles-là.
 *
 * @param instances des copies créées par `createDynamicInstances`
 * @param items ce qu'il faut montrer : une copie par élément, à sa position
 * @param scaleOf la taille de chaque copie (1 : sa taille normale) ; par défaut, 1 pour toutes
 */
export function placeInstances<Item extends Position>(
  instances: InstancedMesh,
  items: ReadonlyArray<Item>,
  scaleOf?: (item: Item) => number,
): void {
  // La capacité est la place réservée à la création : ce qui dépasse n'est pas affiché.
  const capacity = instances.instanceMatrix.count
  const count = Math.min(items.length, capacity)

  // Rien à montrer, et rien n'était montré : il n'y a rien à dire à la carte graphique.
  if (count === 0 && instances.count === 0) return

  for (let index = 0; index < count; index++) {
    const item = items[index]
    if (item === undefined) continue
    const scale = scaleOf ? scaleOf(item) : 1
    placement.makeScale(scale, scale, scale).setPosition(item.x, 0, item.y)
    instances.setMatrixAt(index, placement)
  }

  instances.count = count
  // Les positions ont changé en mémoire ; ce drapeau demande de les renvoyer à la carte
  // graphique avant la prochaine image.
  instances.instanceMatrix.needsUpdate = true
}
