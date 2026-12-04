// Le déplacement d'un joueur : une fonction pure, la même pour tout le monde.
//
// L'hôte s'en sert pour faire avancer la partie ; plus tard, chaque invité s'en servira pour
// anticiper son propre mouvement. Elle ne lit que ce qu'on lui donne et ne retient rien.
//
// Idée centrale : un joueur se déplace « sur des rails ». Les rails sont les lignes et les
// colonnes qui passent par les centres des cases. Un joueur est toujours sur un rail : au moins
// une de ses deux coordonnées est un entier exact. Conséquences :
//   - il ne peut jamais se retrouver à moitié dans un pilier ;
//   - savoir s'il peut avancer revient à regarder une seule case, celle du centre suivant.
import { TOLERANCE_VIRAGE } from './reglages'
import { estLibre, type Position, type Terrain } from './terrain'

/** Les quatre directions possibles. Pas de diagonale. */
export type Direction = 'haut' | 'bas' | 'gauche' | 'droite'

/**
 * Déplace un joueur d'une certaine distance dans une direction, en respectant les obstacles.
 *
 * @param terrain le terrain
 * @param position la position de départ, sur un rail (elle n'est pas modifiée)
 * @param direction la direction demandée
 * @param distance la distance à parcourir, en cases
 * @param tolerance l'aide au virage : écart maximal, en cases, pour glisser dans un couloir
 * @returns la nouvelle position
 */
export function deplacer(
  terrain: Terrain,
  position: Position,
  direction: Direction,
  distance: number,
  tolerance: number = TOLERANCE_VIRAGE,
): Position {
  // Rien à parcourir, ou une valeur absurde : on ne bouge pas.
  if (!(distance > 0)) return { x: position.x, y: position.y }

  // Pour n'écrire la règle qu'une fois, on oublie x et y : on raisonne avec la coordonnée
  // « en long » (dans le sens du mouvement) et la coordonnée « en travers ».
  const horizontal = direction === 'gauche' || direction === 'droite'
  const sens = direction === 'droite' || direction === 'bas' ? 1 : -1
  let enLong = horizontal ? position.x : position.y
  let enTravers = horizontal ? position.y : position.x
  let reste = distance

  // 1. Désaxé : le joueur n'est pas en face d'un couloir. Il glisse d'abord vers celui qui
  //    convient. C'est l'aide au virage. (Étant sur un rail, sa coordonnée en long est entière.)
  if (!Number.isInteger(enTravers)) {
    const couloir = choisirCouloir(terrain, horizontal, enLong + sens, enTravers, tolerance)
    if (couloir === null) return { x: position.x, y: position.y }

    const ecart = Math.abs(couloir - enTravers)
    if (reste < ecart) {
      enTravers += Math.sign(couloir - enTravers) * reste
      reste = 0
    } else {
      // Arrivé dans l'axe : on affecte l'entier au lieu d'additionner, pour rester exactement
      // sur le rail malgré les arrondis des nombres à virgule.
      enTravers = couloir
      reste -= ecart
    }
  }

  // 2. Dans l'axe : il avance de centre en centre, tant que la case suivante est libre.
  while (reste > 0) {
    const suivant = sens > 0 ? Math.floor(enLong) + 1 : Math.ceil(enLong) - 1
    if (!estLibreEn(terrain, horizontal, suivant, enTravers)) break

    const ecart = Math.abs(suivant - enLong)
    if (reste < ecart) {
      enLong += sens * reste
      reste = 0
    } else {
      enLong = suivant // même raison : l'entier exact
      reste -= ecart
    }
  }

  return horizontal ? { x: enLong, y: enTravers } : { x: enTravers, y: enLong }
}

/**
 * Choisit le couloir vers lequel un joueur désaxé peut glisser, ou `null` s'il n'y en a pas.
 *
 * Deux candidats : le couloir juste avant sa coordonnée en travers, et celui juste après. On
 * essaie le plus proche d'abord. Un couloir convient s'il est assez près, et si la case qui se
 * trouve devant le joueur dans ce couloir est libre.
 *
 * @param devant la coordonnée en long de la case située devant le joueur
 */
function choisirCouloir(
  terrain: Terrain,
  horizontal: boolean,
  devant: number,
  enTravers: number,
  tolerance: number,
): number | null {
  const avant = Math.floor(enTravers)
  const apres = avant + 1
  const proche = enTravers - avant <= apres - enTravers ? avant : apres
  const autre = proche === avant ? apres : avant

  const convient = (couloir: number): boolean =>
    Math.abs(couloir - enTravers) <= tolerance && estLibreEn(terrain, horizontal, devant, couloir)

  if (convient(proche)) return proche
  if (convient(autre)) return autre
  return null
}

/** Vrai si la case repérée par ses coordonnées « en long » et « en travers » est libre. */
function estLibreEn(
  terrain: Terrain,
  horizontal: boolean,
  enLong: number,
  enTravers: number,
): boolean {
  return horizontal ? estLibre(terrain, enLong, enTravers) : estLibre(terrain, enTravers, enLong)
}
