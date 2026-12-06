// Le terrain : une grille de cases, vue de dessus.
//
// Repère : la case (0, 0) est le coin haut gauche de la zone jouable ; x grandit vers la droite,
// y vers le bas. Le mur d'enceinte n'est pas rangé dans la grille : tout ce qui est hors de la
// grille est du mur.
//
// Le terrain est un objet simple (des nombres dans un tableau) : il se convertit en JSON tel
// quel, ce qui servira à l'envoyer aux invités.

/** Une case où l'on peut marcher. */
export const EMPTY = 0
/** Le mur d'enceinte : ce qu'on trouve hors de la grille. Jamais rangé dans `tiles`. */
export const WALL = 1
/** Un pilier incassable. */
export const PILLAR = 2
/** Un bloc cassable : il arrête une explosion, qui le détruit. */
export const BLOCK = 3

/** Le contenu d'une case. Des nombres plutôt que des mots : l'état voyagera sur le réseau. */
export type Tile = typeof EMPTY | typeof WALL | typeof PILLAR | typeof BLOCK

/** La place d'un joueur dans la salle : elle fixe son coin de départ et la couleur du casque. */
export type Slot = 1 | 2 | 3 | 4

/** Une position sur le terrain, en cases. Le centre d'une case a des coordonnées entières. */
export interface Position {
  x: number
  y: number
}

/** La grille. La case (x, y) est rangée à l'indice `y * width + x`. */
export interface Arena {
  width: number
  height: number
  tiles: Tile[]
}

/**
 * Crée un terrain avec ses piliers : un pilier sur chaque case dont les deux coordonnées sont
 * impaires, ce qui dessine des couloirs d'une case de large.
 *
 * @param width nombre de cases jouables en largeur (impair)
 * @param height nombre de cases jouables en hauteur (impair)
 * @throws RangeError si une dimension n'est pas impaire : le couloir qui longe le mur serait
 *   coupé par des piliers
 */
export function createArena(width: number, height: number): Arena {
  if (width % 2 !== 1 || height % 2 !== 1) {
    throw new RangeError(`Une grille a des dimensions impaires (reçu : ${width} × ${height}).`)
  }

  const tiles: Tile[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      tiles.push(x % 2 === 1 && y % 2 === 1 ? PILLAR : EMPTY)
    }
  }
  return { width, height, tiles }
}

/**
 * Le contenu de la case (x, y). Hors de la grille, c'est le mur.
 * Les coordonnées attendues sont entières.
 */
export function tileAt(arena: Arena, x: number, y: number): Tile {
  if (x < 0 || y < 0 || x >= arena.width || y >= arena.height) return WALL
  // « ?? WALL » : TypeScript ne sait pas que l'indice tombe forcément dans le tableau.
  return arena.tiles[y * arena.width + x] ?? WALL
}

/** Vrai si l'on peut marcher sur la case (x, y). */
export function isWalkable(arena: Arena, x: number, y: number): boolean {
  return tileAt(arena, x, y) === EMPTY
}

/**
 * Le point de départ d'une place : un coin de la grille. Les places 1 et 2 sont en diagonale :
 * à deux joueurs, on commence le plus loin possible l'un de l'autre.
 */
export function spawnPoint(arena: Arena, slot: Slot): Position {
  const right = arena.width - 1
  const bottom = arena.height - 1
  switch (slot) {
    case 1:
      return { x: 0, y: 0 }
    case 2:
      return { x: right, y: bottom }
    case 3:
      return { x: right, y: 0 }
    case 4:
      return { x: 0, y: bottom }
  }
}
