// L'explosion : une croix de flammes, et les joueurs qu'elle élimine.
//
// Quand la mèche d'une bombe est finie, elle explose : une flamme sur sa case, puis un bras dans
// chacune des quatre directions, long de sa portée. Un mur ou un pilier arrête un bras. Un bloc
// l'arrête aussi, mais il est détruit, et sa case brûle. Une autre bombe n'arrête pas le bras :
// la flamme la traverse et la fait exploser aussitôt.
//
// Une flamme est un objet simple, rangé dans la liste `flames` de la partie. Comme la mèche, sa
// durée se compte en pas de simulation, pas en secondes.
//
// Les flammes règlent aussi le sort des bonus (voir powerUps.ts). Une flamme qui s'allume
// détruit le bonus posé au sol sur sa case, sans être arrêtée par lui. Une flamme qui s'éteint
// laisse apparaître le bonus que cachait le bloc détruit à cet endroit.
import { BLOCK, EMPTY, tileAt } from './arena'
import type { Bomb } from './bombs'
import type { MatchState } from './match'
import { destroyPowerUp, revealPowerUp } from './powerUps'
import { FLAME_TICKS } from './settings'

/** Une case qui brûle. */
export interface Flame {
  /** Sa case. */
  x: number
  y: number
  /** Pas restants avant qu'elle s'éteigne. */
  ticksLeft: number
}

/** Les quatre bras d'une explosion : pour chacun, un pas en x et un pas en y. */
const ARMS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
] as const

/** La flamme qui brûle sur la case (x, y), s'il y en a une. */
export function flameAt(flames: ReadonlyArray<Flame>, x: number, y: number): Flame | undefined {
  for (const flame of flames) {
    if (flame.x === x && flame.y === y) return flame
  }
  return undefined
}

/**
 * Fait vieillir les flammes d'un pas et retire celles qui s'éteignent. Sous une flamme qui
 * s'éteint, le bonus que cachait le bloc détruit apparaît au sol.
 */
export function ageFlames(state: MatchState): void {
  // On parcourt la liste à l'envers : retirer un élément ne décale pas ceux qui restent à voir.
  for (let i = state.flames.length - 1; i >= 0; i--) {
    const flame = state.flames[i]
    if (flame === undefined) continue
    flame.ticksLeft -= 1
    if (flame.ticksLeft <= 0) {
      state.flames.splice(i, 1)
      revealPowerUp(state, flame.x, flame.y)
    }
  }
}

/**
 * Fait exploser les bombes dont la mèche est finie, puis toutes celles que leurs flammes
 * atteignent : c'est la réaction en chaîne. Une bombe touchée par une flamme explose pendant le
 * même pas, quelle que soit la mèche qui lui restait.
 *
 * On ne sait pas d'avance combien de bombes vont partir : chaque explosion peut en déclencher
 * d'autres. Les bombes à faire exploser attendent donc dans une file d'attente, qu'on vide une
 * bombe après l'autre et qui se remplit en cours de route. Le pas est fini quand elle est vide.
 *
 * Les blocs touchés ne sont retirés qu'à la fin, quand toutes les bombes du pas ont explosé.
 * Deux bombes qui explosent au même pas explosent « en même temps » : un bloc détruit par la
 * première doit encore arrêter la seconde. Sans cela, le résultat dépendrait de l'ordre dans
 * lequel le code traite les bombes, et cet ordre n'est pas une règle du jeu.
 */
export function explodeBombs(state: MatchState): void {
  // Presque toujours, aucune bombe ne doit exploser pendant ce pas : on s'arrête tout de suite,
  // sans rien créer. Cette fonction est appelée 60 fois par seconde.
  let anyDue = false
  for (const bomb of state.bombs) {
    if (mustExplode(state, bomb)) anyDue = true
  }
  if (!anyDue) return

  // Les blocs touchés pendant ce pas, repérés par leur indice dans la grille. Un ensemble : un
  // bloc touché par deux bombes n'est noté qu'une fois.
  const destroyed = new Set<number>()

  // La file d'attente : les bombes qui explosent pendant ce pas, dans l'ordre où elles y entrent.
  const queue: Bomb[] = []
  enqueueBombs(state, queue)

  // Cette boucle voit aussi les bombes ajoutées à la file pendant qu'elle tourne : après chaque
  // explosion, on y met celles que les nouvelles flammes viennent d'atteindre.
  for (const bomb of queue) {
    blast(state, bomb, destroyed)
    enqueueBombs(state, queue)
  }

  // La file est vide, toutes les bombes du pas ont explosé : les blocs touchés laissent une
  // case libre.
  for (const tile of destroyed) state.arena.tiles[tile] = EMPTY
}

/** Vrai si cette bombe doit exploser : sa mèche est finie, ou elle est posée sur une case qui brûle. */
function mustExplode(state: MatchState, bomb: Bomb): boolean {
  return bomb.fuse <= 0 || flameAt(state.flames, bomb.x, bomb.y) !== undefined
}

/**
 * Met dans la file d'attente les bombes qui doivent exploser.
 *
 * Une bombe quitte le terrain au moment où elle entre dans la file. Elle ne peut donc pas y
 * entrer deux fois : chaque bombe explose une seule fois, et la cascade finit toujours.
 */
function enqueueBombs(state: MatchState, queue: Bomb[]): void {
  let index = 0
  while (index < state.bombs.length) {
    const bomb = state.bombs[index]
    if (bomb !== undefined && mustExplode(state, bomb)) {
      // La bombe quitte la liste : la suivante prend sa place, on ne change donc pas d'indice.
      state.bombs.splice(index, 1)
      queue.push(bomb)
    } else {
      index += 1
    }
  }
}

/**
 * Élimine tout joueur en vie dont la case brûle.
 *
 * La case d'un joueur est celle où se trouve son centre : sa position arrondie. Un joueur à
 * cheval sur deux cases n'est donc touché que si la flamme est du côté de son centre. Ce qui
 * compte pour mourir est plus petit que ce qu'on voit du personnage : frôler une flamme ne tue
 * pas, et le joueur éliminé a toujours le sentiment d'avoir vraiment été dedans.
 */
export function eliminatePlayers(state: MatchState): void {
  for (const player of state.players) {
    if (!player.alive) continue
    if (flameAt(state.flames, Math.round(player.x), Math.round(player.y))) player.alive = false
  }
}

/** Fait partir les flammes d'une bombe : sa case, puis un bras dans chaque direction. */
function blast(state: MatchState, bomb: Bomb, destroyed: Set<number>): void {
  ignite(state, bomb.x, bomb.y)

  for (const [stepX, stepY] of ARMS) {
    for (let distance = 1; distance <= bomb.range; distance++) {
      const x = bomb.x + stepX * distance
      const y = bomb.y + stepY * distance
      const tile = tileAt(state.arena, x, y)

      // Un mur ou un pilier arrête le bras avant cette case.
      if (tile !== EMPTY && tile !== BLOCK) break

      ignite(state, x, y)

      // Un bloc brûle, est noté « détruit », et arrête le bras.
      if (tile === BLOCK) {
        destroyed.add(y * state.arena.width + x)
        break
      }
    }
  }
}

/**
 * Allume la case (x, y). Le bonus posé au sol à cet endroit est détruit. Si la case brûle
 * déjà, sa flamme repart pour une durée entière.
 */
function ignite(state: MatchState, x: number, y: number): void {
  destroyPowerUp(state, x, y)

  const flame = flameAt(state.flames, x, y)
  if (flame) flame.ticksLeft = FLAME_TICKS
  else state.flames.push({ x, y, ticksLeft: FLAME_TICKS })
}
