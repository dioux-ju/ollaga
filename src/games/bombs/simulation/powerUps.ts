// Les bonus : ce que cachent certains blocs.
//
// Tout est décidé à la création de la partie : quels blocs cachent un bonus, et lequel. Le
// joueur ne le découvre qu'en cassant le bloc, mais la partie, elle, le sait depuis le début.
// On aurait pu tirer au sort au moment où un bloc casse. On ne le fait pas : le résultat
// dépendrait alors de l'ordre des explosions, et le hasard devrait continuer de servir en
// cours de partie. Ici, la graine fixe tout d'avance : même graine, mêmes cachettes.
//
// Un bonus vit dans l'une de deux listes de la partie : `hiddenPowerUps` tant qu'on ne le voit
// pas, `powerUps` une fois au sol. Le faire apparaître, c'est le passer de l'une à l'autre.
import { BLOCK, tileAt, type Arena } from './arena'
import type { MatchState, Player } from './match'
import { randomInt, type Random } from './random'
import {
  MAX_BOMB_CAPACITY,
  MAX_RANGE,
  MAX_SPEED,
  POWER_UP_DENSITY,
  POWER_UP_SHARES,
  SPEED_GAIN,
} from './settings'

/** Les trois sortes de bonus. */
export type PowerUpKind = 'bomb' | 'range' | 'speed'

/** Un bonus, caché sous un bloc ou posé au sol. */
export interface PowerUp {
  /** Sa case. */
  x: number
  y: number
  kind: PowerUpKind
}

/** Le bonus de la case (x, y) dans cette liste, s'il y en a un. */
export function powerUpAt(
  powerUps: ReadonlyArray<PowerUp>,
  x: number,
  y: number,
): PowerUp | undefined {
  for (const powerUp of powerUps) {
    if (powerUp.x === x && powerUp.y === y) return powerUp
  }
  return undefined
}

/**
 * Tire quels blocs cachent un bonus, et lequel. Rend la liste des bonus cachés ; le terrain
 * n'est pas modifié.
 *
 * Comme pour les blocs, les nombres sont exacts et seul l'emplacement est tiré au sort : la
 * part `density` des blocs, arrondie, dont 40 % de bombes et 40 % de portées (arrondis), la
 * vitesse recevant le reste. Deux parties de même taille offrent ainsi toujours autant de
 * bonus : aucune ne se joue sans un seul bonus de vitesse.
 *
 * @param density part des blocs qui cachent un bonus, de 0 à 1
 */
export function hidePowerUps(
  arena: Arena,
  random: Random,
  density: number = POWER_UP_DENSITY,
): PowerUp[] {
  // 1. Les cases à bloc, dans l'ordre de la grille. On note leur indice dans `tiles`.
  const blocks: number[] = []
  for (let y = 0; y < arena.height; y++) {
    for (let x = 0; x < arena.width; x++) {
      if (tileAt(arena, x, y) === BLOCK) blocks.push(y * arena.width + x)
    }
  }

  // 2. Le nombre de bonus, puis de chaque sorte. La portée ne dépasse jamais ce qui reste
  //    après les bombes : sur un tout petit nombre, les deux arrondis pourraient sinon donner
  //    plus de bonus qu'il n'y en a.
  const count = Math.round(blocks.length * density)
  const bombCount = Math.round(count * POWER_UP_SHARES.bomb)
  const rangeCount = Math.min(Math.round(count * POWER_UP_SHARES.range), count - bombCount)

  // 3. On tire `count` blocs, sans jamais tirer deux fois le même : le même début de mélange
  //    que pour poser les blocs (voir `addBlocks`). Les premiers tirés cachent une bombe, les
  //    suivants une portée, les derniers une vitesse. Comme les blocs sont tirés au hasard, les
  //    sortes se retrouvent mêlées sur le terrain.
  const hidden: PowerUp[] = []
  for (let i = 0; i < count; i++) {
    const j = i + randomInt(random, blocks.length - i)
    const picked = blocks[j]
    const displaced = blocks[i]
    // Les deux positions sont toujours dans la liste : ce test est là pour TypeScript.
    if (picked === undefined || displaced === undefined) continue
    blocks[i] = picked
    blocks[j] = displaced

    let kind: PowerUpKind = 'speed'
    if (i < bombCount) kind = 'bomb'
    else if (i < bombCount + rangeCount) kind = 'range'
    hidden.push({ x: picked % arena.width, y: Math.floor(picked / arena.width), kind })
  }
  return hidden
}

/**
 * Fait apparaître au sol le bonus caché sous la case (x, y), s'il y en a un.
 *
 * Appelée quand la flamme de cette case s'éteint. Une flamme ne brûle jamais sur un bloc
 * encore debout : un bonus caché à cet endroit est donc forcément celui d'un bloc détruit, et
 * il n'y a rien d'autre à vérifier. Le bonus n'a pas de minuteur à lui : c'est l'extinction de
 * la flamme qui date son apparition.
 */
export function revealPowerUp(state: MatchState, x: number, y: number): void {
  const index = indexAt(state.hiddenPowerUps, x, y)
  if (index === -1) return
  const [powerUp] = state.hiddenPowerUps.splice(index, 1)
  if (powerUp) state.powerUps.push(powerUp)
}

/**
 * Détruit le bonus au sol de la case (x, y), s'il y en a un.
 *
 * Appelée quand une flamme s'allume sur cette case. Seuls les bonus au sol sont concernés : un
 * bonus encore caché, sous un bloc ou sous les flammes de son bloc, ne risque rien.
 */
export function destroyPowerUp(state: MatchState, x: number, y: number): void {
  const index = indexAt(state.powerUps, x, y)
  if (index !== -1) state.powerUps.splice(index, 1)
}

/**
 * Le joueur ramasse le bonus de sa case, s'il y en a un : l'effet s'applique, le bonus disparaît.
 *
 * La case d'un joueur est celle où se trouve son centre, comme pour poser une bombe ou être
 * touché par une flamme. Chaque valeur a un plafond : arrivé au maximum, le joueur ramasse
 * quand même le bonus, qui disparaît sans effet. Il le retire ainsi aux autres.
 */
export function pickUpPowerUp(state: MatchState, player: Player): void {
  const index = indexAt(state.powerUps, Math.round(player.x), Math.round(player.y))
  if (index === -1) return
  const [powerUp] = state.powerUps.splice(index, 1)
  if (!powerUp) return

  if (powerUp.kind === 'bomb') {
    player.bombCapacity = Math.min(player.bombCapacity + 1, MAX_BOMB_CAPACITY)
  } else if (powerUp.kind === 'range') {
    player.range = Math.min(player.range + 1, MAX_RANGE)
  } else {
    player.speed = Math.min(player.speed + SPEED_GAIN, MAX_SPEED)
  }
}

/** La position, dans cette liste, du bonus de la case (x, y) ; -1 s'il n'y en a pas. */
function indexAt(powerUps: ReadonlyArray<PowerUp>, x: number, y: number): number {
  for (let i = 0; i < powerUps.length; i++) {
    const powerUp = powerUps[i]
    if (powerUp !== undefined && powerUp.x === x && powerUp.y === y) return i
  }
  return -1
}
