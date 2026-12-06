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
//
// Les bombes : une bombe ferme sa case comme un pilier, sauf pour un joueur qui la chevauche,
// c'est-à-dire qui se trouve à moins d'une case de son centre. Celui qui vient de la poser est
// dessus : il peut en sortir. Arrivé au centre d'une case voisine, il est à une case exactement :
// il ne la chevauche plus, et elle le bloque comme les autres. La règle ne retient donc rien
// (« qui a le droit de passer ») : elle se lit dans les positions du moment.
import { CORNER_TOLERANCE } from './settings'
import { isWalkable, type Position, type Arena } from './arena'

/** Les quatre directions possibles. Pas de diagonale. */
export type Direction = 'up' | 'down' | 'left' | 'right'

/**
 * Déplace un joueur d'une certaine distance dans une direction, en respectant les obstacles.
 *
 * @param arena le terrain
 * @param bombs les cases occupées par une bombe
 * @param position la position de départ, sur un rail (elle n'est pas modifiée)
 * @param direction la direction demandée
 * @param distance la distance à parcourir, en cases
 * @param tolerance l'aide au virage : écart maximal, en cases, pour glisser dans un couloir
 * @returns la nouvelle position
 */
export function move(
  arena: Arena,
  bombs: ReadonlyArray<Position>,
  position: Position,
  direction: Direction,
  distance: number,
  tolerance: number = CORNER_TOLERANCE,
): Position {
  // Rien à parcourir, ou une valeur absurde : on ne bouge pas.
  if (!(distance > 0)) return { x: position.x, y: position.y }

  // Pour n'écrire la règle qu'une fois, on oublie x et y : on raisonne avec la coordonnée
  // « en long » (dans le sens du mouvement) et la coordonnée « en travers ».
  const horizontal = direction === 'left' || direction === 'right'
  const sign = direction === 'right' || direction === 'down' ? 1 : -1
  let along = horizontal ? position.x : position.y
  let across = horizontal ? position.y : position.x
  let remaining = distance

  // 1. Désaxé : le joueur n'est pas en face d'un couloir. Il glisse d'abord vers celui qui
  //    convient. C'est l'aide au virage. (Étant sur un rail, sa coordonnée en long est entière.)
  if (!Number.isInteger(across)) {
    const corridor = chooseCorridor(arena, bombs, horizontal, along + sign, across, tolerance)
    if (corridor === null) return { x: position.x, y: position.y }

    const gap = Math.abs(corridor - across)
    if (remaining < gap) {
      across += Math.sign(corridor - across) * remaining
      remaining = 0
    } else {
      // Arrivé dans l'axe : on affecte l'entier au lieu d'additionner, pour rester exactement
      // sur le rail malgré les arrondis des nombres à virgule.
      across = corridor
      remaining -= gap
    }
  }

  // 2. Dans l'axe : il avance de centre en centre, tant que la case suivante est libre.
  while (remaining > 0) {
    const next = sign > 0 ? Math.floor(along) + 1 : Math.ceil(along) - 1
    if (!isWalkableAt(arena, horizontal, next, across)) break

    const gap = Math.abs(next - along)

    // Une bombe sur la case suivante l'arrête, sauf s'il la chevauche. Il est dans son axe :
    // il la chevauche quand il est à moins d'une case de son centre. L'écart vaut une case
    // entière seulement quand il se tient au centre de la case d'avant : c'est là qu'il bute.
    if (gap >= 1 && hasBombAt(bombs, horizontal, next, across)) break

    if (remaining < gap) {
      along += sign * remaining
      remaining = 0
    } else {
      along = next // même raison : l'entier exact
      remaining -= gap
    }
  }

  return horizontal ? { x: along, y: across } : { x: across, y: along }
}

/**
 * Choisit le couloir vers lequel un joueur désaxé peut glisser, ou `null` s'il n'y en a pas.
 *
 * Deux candidats : le couloir juste avant sa coordonnée en travers, et celui juste après. On
 * essaie le plus proche d'abord. Un couloir convient s'il est assez près, et si la case qui se
 * trouve devant le joueur dans ce couloir est libre et sans bombe. (Cette case est à une case
 * entière devant lui : il ne peut pas chevaucher une bombe qui s'y trouve.)
 *
 * @param ahead la coordonnée en long de la case située devant le joueur
 */
function chooseCorridor(
  arena: Arena,
  bombs: ReadonlyArray<Position>,
  horizontal: boolean,
  ahead: number,
  across: number,
  tolerance: number,
): number | null {
  const before = Math.floor(across)
  const after = before + 1
  const nearest = across - before <= after - across ? before : after
  const other = nearest === before ? after : before

  const fits = (corridor: number): boolean =>
    Math.abs(corridor - across) <= tolerance &&
    isWalkableAt(arena, horizontal, ahead, corridor) &&
    !hasBombAt(bombs, horizontal, ahead, corridor)

  if (fits(nearest)) return nearest
  if (fits(other)) return other
  return null
}

/** Vrai si la case repérée par ses coordonnées « en long » et « en travers » est libre. */
function isWalkableAt(arena: Arena, horizontal: boolean, along: number, across: number): boolean {
  return horizontal ? isWalkable(arena, along, across) : isWalkable(arena, across, along)
}

/** Vrai si une bombe occupe la case repérée par ses coordonnées « en long » et « en travers ». */
function hasBombAt(
  bombs: ReadonlyArray<Position>,
  horizontal: boolean,
  along: number,
  across: number,
): boolean {
  const x = horizontal ? along : across
  const y = horizontal ? across : along
  for (const bomb of bombs) {
    if (bomb.x === x && bomb.y === y) return true
  }
  return false
}
