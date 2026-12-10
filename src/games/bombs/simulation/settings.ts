// Tous les réglages du jeu de bombes, réunis ici : on peut les ajuster à l'essai sans chercher
// dans le code. La simulation les lit ; aucun autre fichier ne les redéfinit.

/** Nombre de pas de simulation par seconde. La partie avance à ce rythme, quel que soit l'écran. */
export const TICKS_PER_SECOND = 60

/** Durée d'un pas de simulation, en secondes. */
export const TICK_DURATION = 1 / TICKS_PER_SECOND

/**
 * Nombre maximal de pas joués pour une seule image. Après une longue absence (onglet en
 * arrière-plan, image très lente), le jeu ralentit au lieu de rattraper son retard d'un bond.
 */
export const MAX_TICKS_PER_FRAME = 5

/** Vitesse d'un joueur au départ, en cases par seconde. */
export const BASE_SPEED = 3.5

/** Ce qu'un bonus de vitesse ajoute, en cases par seconde. */
export const SPEED_GAIN = 0.5

/** Vitesse maximale d'un joueur, en cases par seconde. */
export const MAX_SPEED = 6

/**
 * Aide au virage : écart maximal, en cases, entre le joueur et un couloir pour qu'il y glisse
 * de lui-même quand il tourne. Point de sensation, à régler à l'essai.
 */
export const CORNER_TOLERANCE = 0.75

/** Nombre de bombes qu'un joueur peut avoir posées en même temps, au départ. */
export const STARTING_BOMB_CAPACITY = 1

/** Nombre maximal de bombes posées en même temps, quel que soit le nombre de bonus ramassés. */
export const MAX_BOMB_CAPACITY = 8

/** Portée d'une explosion au départ : le nombre de cases parcourues dans chaque direction. */
export const STARTING_RANGE = 2

/** Portée maximale d'une explosion, en cases. */
export const MAX_RANGE = 8

/** Durée de la mèche, en secondes : le temps entre la pose d'une bombe et son explosion. */
export const FUSE_DURATION = 2.5

/**
 * La même durée, en pas de simulation (150). La partie ne connaît pas les secondes : elle
 * compte des pas.
 */
export const FUSE_TICKS = Math.round(FUSE_DURATION * TICKS_PER_SECOND)

/** Durée d'une flamme, en secondes : le temps pendant lequel elle reste visible et mortelle. */
export const FLAME_DURATION = 0.5

/** La même durée, en pas de simulation (30). */
export const FLAME_TICKS = Math.round(FLAME_DURATION * TICKS_PER_SECOND)

/**
 * Densité des blocs cassables : la part des cases éligibles (vides, hors zones de départ) qui
 * reçoivent un bloc au début de la partie. 0,75 : trois cases sur quatre.
 */
export const BLOCK_DENSITY = 0.75

/** Part des blocs qui cachent un bonus. 0,35 : un peu plus d'un bloc sur trois. */
export const POWER_UP_DENSITY = 0.35

/** La répartition des bonus cachés. La vitesse reçoit ce qui reste après les deux autres. */
export const POWER_UP_SHARES = { bomb: 0.4, range: 0.4, speed: 0.2 }

/** Les tailles de grille proposées, en cases jouables. Toujours impaires : voir arena.ts. */
export const GRID_SIZES = {
  small: { width: 11, height: 9 },
  classic: { width: 13, height: 11 },
  large: { width: 15, height: 13 },
} as const

/** Le nom d'une taille de grille. */
export type GridSize = keyof typeof GRID_SIZES

/** La taille utilisée tant que personne n'en a choisi une autre. */
export const DEFAULT_GRID_SIZE: GridSize = 'classic'

/** Durée d'une partie, en secondes : c'est le chrono. À zéro, la partie est nulle. */
export const MATCH_DURATION = 180

/** La même durée, en pas de simulation (10 800). */
export const MATCH_TICKS = Math.round(MATCH_DURATION * TICKS_PER_SECOND)

/** Délai, en secondes, entre le moment où il ne reste qu'un joueur ou aucun et la conclusion. */
export const END_DELAY = 1

/** Le même délai, en pas de simulation (60). */
export const END_DELAY_TICKS = Math.round(END_DELAY * TICKS_PER_SECOND)

/** Durée d'affichage du résultat, en secondes, avant la suite. */
export const RESULT_DISPLAY_DURATION = 3

/** La même durée, en pas de simulation (180). */
export const RESULT_DISPLAY_TICKS = Math.round(RESULT_DISPLAY_DURATION * TICKS_PER_SECOND)

/**
 * Marge de sécurité d'un bot, en secondes : il ne pose une bombe que s'il peut rejoindre un
 * abri avec cette avance sur l'explosion.
 */
export const BOT_SAFETY_MARGIN = 0.5

/** La même marge, en pas de simulation (30). */
export const BOT_SAFETY_MARGIN_TICKS = Math.round(BOT_SAFETY_MARGIN * TICKS_PER_SECOND)
