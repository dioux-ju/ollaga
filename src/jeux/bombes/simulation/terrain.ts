// Le terrain : une grille de cases, vue de dessus.
//
// Repère : la case (0, 0) est le coin haut gauche de la zone jouable ; x grandit vers la droite,
// y vers le bas. Le mur d'enceinte n'est pas rangé dans la grille : tout ce qui est hors de la
// grille est du mur.
//
// Le terrain est un objet simple (des nombres dans un tableau) : il se convertit en JSON tel
// quel, ce qui servira à l'envoyer aux invités.

/** Une case où l'on peut marcher. */
export const VIDE = 0
/** Le mur d'enceinte : ce qu'on trouve hors de la grille. Jamais rangé dans `cases`. */
export const MUR = 1
/** Un pilier incassable. */
export const PILIER = 2

/** Le contenu d'une case. Des nombres plutôt que des mots : l'état voyagera sur le réseau. */
export type Case = typeof VIDE | typeof MUR | typeof PILIER

/** La place d'un joueur dans la salle : elle fixe son coin de départ et la couleur du casque. */
export type Place = 1 | 2 | 3 | 4

/** Une position sur le terrain, en cases. Le centre d'une case a des coordonnées entières. */
export interface Position {
  x: number
  y: number
}

/** La grille. La case (x, y) est rangée à l'indice `y * largeur + x`. */
export interface Terrain {
  largeur: number
  hauteur: number
  cases: Case[]
}

/**
 * Crée un terrain avec ses piliers : un pilier sur chaque case dont les deux coordonnées sont
 * impaires, ce qui dessine des couloirs d'une case de large.
 *
 * @param largeur nombre de cases jouables en largeur (impair)
 * @param hauteur nombre de cases jouables en hauteur (impair)
 * @throws RangeError si une dimension n'est pas impaire : le couloir qui longe le mur serait
 *   coupé par des piliers
 */
export function creerTerrain(largeur: number, hauteur: number): Terrain {
  if (largeur % 2 !== 1 || hauteur % 2 !== 1) {
    throw new RangeError(`Une grille a des dimensions impaires (reçu : ${largeur} × ${hauteur}).`)
  }

  const cases: Case[] = []
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      cases.push(x % 2 === 1 && y % 2 === 1 ? PILIER : VIDE)
    }
  }
  return { largeur, hauteur, cases }
}

/**
 * Le contenu de la case (x, y). Hors de la grille, c'est le mur.
 * Les coordonnées attendues sont entières.
 */
export function caseEn(terrain: Terrain, x: number, y: number): Case {
  if (x < 0 || y < 0 || x >= terrain.largeur || y >= terrain.hauteur) return MUR
  // « ?? MUR » : TypeScript ne sait pas que l'indice tombe forcément dans le tableau.
  return terrain.cases[y * terrain.largeur + x] ?? MUR
}

/** Vrai si l'on peut marcher sur la case (x, y). */
export function estLibre(terrain: Terrain, x: number, y: number): boolean {
  return caseEn(terrain, x, y) === VIDE
}

/**
 * Le point de départ d'une place : un coin de la grille. Les places 1 et 2 sont en diagonale :
 * à deux joueurs, on commence le plus loin possible l'un de l'autre.
 */
export function departDeLaPlace(terrain: Terrain, place: Place): Position {
  const droite = terrain.largeur - 1
  const bas = terrain.hauteur - 1
  switch (place) {
    case 1:
      return { x: 0, y: 0 }
    case 2:
      return { x: droite, y: bas }
    case 3:
      return { x: droite, y: 0 }
    case 4:
      return { x: 0, y: bas }
  }
}
