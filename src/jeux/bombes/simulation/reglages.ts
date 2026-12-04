// Tous les réglages du jeu de bombes, réunis ici : on peut les ajuster à l'essai sans chercher
// dans le code. La simulation les lit ; aucun autre fichier ne les redéfinit.

/** Nombre de pas de simulation par seconde. La partie avance à ce rythme, quel que soit l'écran. */
export const PAS_PAR_SECONDE = 60

/** Durée d'un pas de simulation, en secondes. */
export const DUREE_PAS = 1 / PAS_PAR_SECONDE

/**
 * Nombre maximal de pas joués pour une seule image. Après une longue absence (onglet en
 * arrière-plan, image très lente), le jeu ralentit au lieu de rattraper son retard d'un bond.
 */
export const PAS_MAX_PAR_IMAGE = 5

/** Vitesse d'un joueur au départ, en cases par seconde. */
export const VITESSE_BASE = 3.5

/**
 * Aide au virage : écart maximal, en cases, entre le joueur et un couloir pour qu'il y glisse
 * de lui-même quand il tourne. Point de sensation, à régler à l'essai.
 */
export const TOLERANCE_VIRAGE = 0.75

/** Les tailles de grille proposées, en cases jouables. Toujours impaires : voir terrain.ts. */
export const TAILLES_GRILLE = {
  petite: { largeur: 11, hauteur: 9 },
  classique: { largeur: 13, hauteur: 11 },
  grande: { largeur: 15, hauteur: 13 },
} as const

/** Le nom d'une taille de grille. */
export type TailleGrille = keyof typeof TAILLES_GRILLE

/** La taille utilisée tant que personne n'en a choisi une autre. */
export const TAILLE_PAR_DEFAUT: TailleGrille = 'classique'
