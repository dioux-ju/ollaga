// Les bots : de faux joueurs, joués par l'ordinateur.
//
// Un bot ne touche jamais à la partie. Comme un clavier, il produit une commande : une direction
// ou rien, une bombe ou non. Les règles la jouent ensuite comme celle de n'importe quel joueur
// (voir `advance` dans match.ts) : un bot marche, pose et meurt par le même code qu'un humain.
//
// Un bot ne retient rien d'un pas à l'autre : à chaque pas il regarde la partie telle qu'elle
// est, et décide. Tout ce qu'il sait est dans l'état de la partie. Il ne tire rien au sort : la
// même partie donne toujours la même décision.
//
// Comment il décide, dans l'ordre :
//   1. il dresse la carte du danger : les cases qu'une bombe posée touchera en explosant, et
//      celles qui brûlent déjà ;
//   2. si sa case est dangereuse, il fuit vers la case sûre la plus proche ;
//   3. sinon, si une de ses bombes est posée, il attend qu'elle explose : une bombe à la fois ;
//   4. sinon, il creuse : il va à la case la plus proche qui touche un bloc, et y pose sa bombe.
//      Il ne choisit qu'une case d'où il aura le temps de rejoindre un abri.
// Quand il n'a rien à faire, il se cale au centre de sa case.
//
// Il ne compte pas le temps : une case est dangereuse ou ne l'est pas, quelle que soit la mèche
// qui reste à la bombe. C'est voulu (des bots « ultra simples »), et c'est par là qu'on les bat.
//
// La case d'un bot est celle de son centre, sa position arrondie : la même règle que pour poser
// une bombe ou être touché par une flamme.
import { BLOCK, EMPTY, type Arena } from './arena'
import { forEachBlastTile } from './blast'
import type { Command, MatchState, Player } from './match'
import { BOT_SAFETY_MARGIN_TICKS, FUSE_TICKS, TICK_DURATION, TICKS_PER_SECOND } from './settings'

// --- Les commandes -------------------------------------------------------------------------
//
// Un bot rend toujours l'une des commandes ci-dessous. Ce sont des objets partagés, créés une
// fois : personne ne doit les modifier.

/** La commande de celui qui ne demande rien. */
const IDLE: Command = { direction: null, bomb: false }

/** La commande de celui qui pose une bombe sous lui, sans bouger. */
const PLACE_BOMB: Command = { direction: null, bomb: true }

const MOVE_UP: Command = { direction: 'up', bomb: false }
const MOVE_DOWN: Command = { direction: 'down', bomb: false }
const MOVE_LEFT: Command = { direction: 'left', bomb: false }
const MOVE_RIGHT: Command = { direction: 'right', bomb: false }

/**
 * Les quatre déplacements, dans l'ordre où un parcours regarde les voisines d'une case : haut,
 * bas, gauche, droite. Cet ordre départage deux chemins de même longueur : le premier trouvé
 * gagne. Le rang d'un déplacement dans cette liste sert de numéro à sa direction.
 */
const MOVES: ReadonlyArray<Command> = [MOVE_UP, MOVE_DOWN, MOVE_LEFT, MOVE_RIGHT]

// --- La mémoire de travail -------------------------------------------------------------------
//
// Décider demande quelques tableaux d'une valeur par case : où est le danger, quelles cases un
// parcours a déjà vues. Les créer à chaque décision ferait travailler le ramasse-miettes 60 fois
// par seconde et par bot. Ils sont donc créés une fois, et réécrits à chaque décision.
//
// Ce n'est pas de l'état : rien de ce qu'ils contiennent ne sert à la décision suivante. Une
// case y est repérée par son indice dans la grille (`y * width + x`), comme dans `arena.tiles`.
//
// Partout dans ce fichier, lire un tableau s'écrit `tableau[i] ?? 0` : TypeScript ne sait pas
// que l'indice tombe forcément dans le tableau.

/** Ce qu'un parcours en largeur a trouvé (voir `searchFrom`). */
interface Search {
  /** Les cases atteintes, de la plus proche du départ à la plus lointaine. */
  queue: Int16Array
  /** Pour chaque case : sa distance au départ, en cases ; -1 si elle n'est pas atteinte. */
  distance: Int16Array
  /** Pour chaque case atteinte : le numéro (voir `MOVES`) du premier pas du chemin qui y mène. */
  firstMove: Int8Array
}

/** Crée de quoi noter un parcours sur un terrain de `size` cases. */
function createSearch(size: number): Search {
  return {
    queue: new Int16Array(size),
    distance: new Int16Array(size),
    firstMove: new Int8Array(size),
  }
}

/** Le nombre de cases pour lequel la mémoire de travail est taillée. */
let size = 0
/** La largeur du terrain examiné : de quoi passer de (x, y) à l'indice d'une case. */
let width = 0
/** Pour chaque case : 1 si elle est dangereuse. */
let danger = new Uint8Array(0)
/** Pour chaque case : 1 si elle est fermée, c'est-à-dire si une bombe l'occupe ou si elle brûle. */
let closed = new Uint8Array(0)
/** Le parcours fait depuis la case du bot. */
let paths = createSearch(0)
/** Pour chaque case : 1 si l'explosion de la bombe que le bot songe à poser la toucherait. */
let blast = new Uint8Array(0)
/** Le parcours fait depuis un poste, à la recherche d'un abri. */
let shelters = createSearch(0)

/** Met la mémoire de travail à la taille de ce terrain, et l'efface. */
function prepareWorkspace(arena: Arena): void {
  const tileCount = arena.width * arena.height
  // Les tableaux ne sont recréés que si le terrain a changé de taille : en pratique, une fois.
  if (tileCount !== size) {
    size = tileCount
    danger = new Uint8Array(size)
    closed = new Uint8Array(size)
    paths = createSearch(size)
    blast = new Uint8Array(size)
    shelters = createSearch(size)
  }
  width = arena.width
  danger.fill(0)
  closed.fill(0)
}

// --- La décision -----------------------------------------------------------------------------

/**
 * Ce que ce bot demande pour le pas à venir.
 *
 * @param state la partie, qui n'est pas modifiée
 * @param bot le joueur à faire jouer
 */
export function decideBot(state: MatchState, bot: Player): Command {
  prepareWorkspace(state.arena)
  markDanger(state)

  const tile = Math.round(bot.y) * width + Math.round(bot.x)

  // Sa case est dangereuse : il fuit. Sans issue, il ne bouge pas.
  if (danger[tile] === 1) return flee(state.arena, tile) ?? settle(bot)

  // Une de ses bombes est posée : il attend à l'abri qu'elle explose.
  if (hasPlacedBomb(state, bot)) return settle(bot)

  // Il est libre : il creuse. Sans bloc à sa portée, il attend.
  return dig(state.arena, bot, tile) ?? settle(bot)
}

/**
 * Écrit dans `commands` la commande de chaque bot, à son rang dans `state.players` : c'est là
 * que `advance` la lira. Les rangs des humains ne sont pas touchés ; c'est à celui qui appelle
 * d'y mettre leurs commandes.
 *
 * Un bot éliminé reçoit la commande vide : sa dernière décision ne reste pas dans la liste.
 */
export function fillBotCommands(state: MatchState, commands: Command[]): void {
  for (let index = 0; index < state.players.length; index++) {
    const player = state.players[index]
    if (player === undefined || !player.bot) continue
    commands[index] = player.alive ? decideBot(state, player) : IDLE
  }
}

// --- Le danger -------------------------------------------------------------------------------

/**
 * Dresse la carte du danger. Une case est dangereuse si l'explosion d'une bombe posée la
 * toucherait, quelle que soit la mèche qui lui reste, ou si elle brûle.
 *
 * Note aussi les cases fermées : celles qu'occupe une bombe, et celles qui brûlent.
 */
function markDanger(state: MatchState): void {
  for (const bomb of state.bombs) {
    closed[bomb.y * width + bomb.x] = 1
    // Les cases de son explosion sont demandées à la règle elle-même (voir blast.ts).
    forEachBlastTile(state.arena, bomb.x, bomb.y, bomb.range, markDangerous)
  }
  for (const flame of state.flames) {
    const tile = flame.y * width + flame.x
    danger[tile] = 1
    closed[tile] = 1
  }
}

/**
 * Note la case (x, y) comme dangereuse. C'est une fonction du fichier, et non une fonction
 * écrite sur place à chaque appel : aucune n'est créée pendant la décision.
 */
function markDangerous(x: number, y: number): void {
  danger[y * width + x] = 1
}

// --- Fuir, se caler --------------------------------------------------------------------------

/**
 * Le premier pas vers la case sûre la plus proche, ou `null` s'il n'y en a aucune d'atteignable.
 *
 * Pour fuir, le bot traverse des cases dangereuses : il n'a pas le choix, il y est. Mais il ne
 * traverse ni bombe ni flamme.
 *
 * @param start la case du bot
 */
function flee(arena: Arena, start: number): Command | null {
  const count = searchFrom(arena, start, closed, paths)
  // Les cases sont rangées de la plus proche à la plus lointaine : la première qui n'est pas
  // dangereuse est l'abri. On saute le rang 0 : c'est la case du bot, qu'on sait dangereuse.
  for (let i = 1; i < count; i++) {
    const tile = paths.queue[i] ?? 0
    if (danger[tile] === 0) return MOVES[paths.firstMove[tile] ?? 0] ?? null
  }
  return null
}

/**
 * Se cale : rejoint le centre de sa case, puis ne demande plus rien.
 *
 * Un bot qui arrive sur une case sûre s'arrête dès que son centre y est : il est alors à cheval
 * sur la case qu'il quitte. Il finit donc d'entrer. Il s'arrête à moins d'un pas de marche du
 * centre : en demandant un pas de plus, il le dépasserait, puis reviendrait, sans fin.
 */
function settle(bot: Player): Command {
  /** La distance qu'il parcourt en un pas. */
  const reach = bot.speed * TICK_DURATION
  const offsetX = Math.round(bot.x) - bot.x
  const offsetY = Math.round(bot.y) - bot.y

  // Il est toujours sur un rail (voir movement.ts) : un seul des deux écarts n'est pas nul.
  if (offsetY < -reach) return MOVE_UP
  if (offsetY > reach) return MOVE_DOWN
  if (offsetX < -reach) return MOVE_LEFT
  if (offsetX > reach) return MOVE_RIGHT
  return IDLE
}

// --- Creuser ---------------------------------------------------------------------------------

/** Vrai si une bombe de ce bot est posée sur le terrain. */
function hasPlacedBomb(state: MatchState, bot: Player): boolean {
  for (const bomb of state.bombs) {
    if (bomb.owner === bot.slot) return true
  }
  return false
}

/**
 * Ce qu'il faut demander pour creuser : poser la bombe si le bot est à son poste, sinon le
 * premier pas vers ce poste. `null` s'il n'y a aucun poste à sa portée.
 *
 * Un poste est une case qui touche un bloc, et d'où le bot aura le temps de s'abriter une fois
 * la bombe posée. Il prend le plus proche, et n'y va que par des cases sûres : il ne met jamais
 * le pied sur une case dangereuse pour rejoindre un bloc.
 *
 * @param start la case du bot
 */
function dig(arena: Arena, bot: Player, start: number): Command | null {
  // Le calque du danger sert de barrière : une bombe, une flamme ou une case qu'une explosion
  // touchera, le parcours n'y passe pas.
  const count = searchFrom(arena, start, danger, paths)
  const maxDistance = maxShelterDistance(bot)

  // De la case la plus proche à la plus lointaine, celle du bot comprise.
  for (let i = 0; i < count; i++) {
    const tile = paths.queue[i] ?? 0
    if (!touchesBlock(arena, tile)) continue
    if (!hasShelter(arena, tile, bot.range, maxDistance)) continue

    return tile === start ? PLACE_BOMB : (MOVES[paths.firstMove[tile] ?? 0] ?? null)
  }
  return null
}

/** Vrai si l'une des quatre voisines de cette case est un bloc. */
function touchesBlock(arena: Arena, tile: number): boolean {
  for (let move = 0; move < MOVES.length; move++) {
    const neighbor = neighborOf(arena, tile, move)
    if (neighbor !== -1 && arena.tiles[neighbor] === BLOCK) return true
  }
  return false
}

/**
 * Le plus long chemin, en cases, que ce bot accepte entre son poste et son abri.
 *
 * C'est ce qu'il parcourt à sa vitesse pendant la mèche, moins une marge de sécurité, moins
 * une case : au moment de poser, il peut être à cheval sur la case d'avant, donc à une
 * demi-case du centre du poste, du mauvais côté.
 */
function maxShelterDistance(bot: Player): number {
  const ticks = FUSE_TICKS - BOT_SAFETY_MARGIN_TICKS
  // On divise par le nombre de pas par seconde, au lieu de multiplier par la durée d'un pas :
  // le compte tombe juste (7 cases, et non 6,9999…, à la vitesse de départ).
  return Math.floor((ticks * bot.speed) / TICKS_PER_SECOND) - 1
}

/**
 * Vrai si, une bombe de cette portée posée sur `spot`, le bot aurait un abri : une case sûre
 * que son explosion ne touche pas, à `maxDistance` cases au plus, par un chemin de cases sûres.
 */
function hasShelter(arena: Arena, spot: number, range: number, maxDistance: number): boolean {
  // Les cases que toucherait cette bombe, demandées à la règle elle-même.
  blast.fill(0)
  forEachBlastTile(arena, spot % width, Math.floor(spot / width), range, markBlast)

  const count = searchFrom(arena, spot, danger, shelters, maxDistance)
  // On saute le rang 0 : c'est le poste lui-même, sous la bombe.
  for (let i = 1; i < count; i++) {
    if (blast[shelters.queue[i] ?? 0] === 0) return true
  }
  return false
}

/** Note que l'explosion de la bombe envisagée toucherait la case (x, y). */
function markBlast(x: number, y: number): void {
  blast[y * width + x] = 1
}

// --- Le parcours en largeur ------------------------------------------------------------------

/**
 * Parcourt le terrain depuis une case, de voisine en voisine, et note ce qu'il trouve dans
 * `search` : les cases atteintes, de la plus proche à la plus lointaine, la distance de chacune
 * et le premier pas du chemin qui y mène.
 *
 * C'est un parcours en largeur : on visite d'abord le départ, puis toutes les cases à 1 case de
 * lui, puis toutes celles à 2 cases, et ainsi de suite. Les cases à visiter attendent dans une
 * file ; chaque case visitée y ajoute ses voisines pas encore vues. Une case est donc toujours
 * atteinte par un chemin le plus court possible.
 *
 * On ne passe que par les cases où l'on peut marcher. Le départ fait exception : c'est là qu'on
 * est, qu'il soit « barré » ou non.
 *
 * @param start la case de départ
 * @param blocked pour chaque case : 1 si le parcours ne doit pas y passer
 * @param search où noter le résultat
 * @param maxDistance le parcours ne va pas plus loin que ce nombre de cases ; sans lui, il va
 *   partout où il peut
 * @returns le nombre de cases atteintes, départ compris : les premières de `search.queue`
 */
function searchFrom(
  arena: Arena,
  start: number,
  blocked: Uint8Array,
  search: Search,
  maxDistance = Infinity,
): number {
  const { queue, distance, firstMove } = search
  distance.fill(-1)

  queue[0] = start
  distance[start] = 0
  let count = 1

  // `head` est la tête de la file : la prochaine case à visiter. Celles d'avant sont faites,
  // celles d'après attendent. La file s'allonge pendant qu'on la lit.
  for (let head = 0; head < count; head++) {
    const tile = queue[head] ?? 0
    /** La distance des voisines de cette case, si on les atteint par elle. */
    const next = (distance[tile] ?? 0) + 1
    // Les cases sont visitées de la plus proche à la plus lointaine : si les voisines de
    // celle-ci sont trop loin, celles de toutes les suivantes le sont aussi.
    if (next > maxDistance) break

    for (let move = 0; move < MOVES.length; move++) {
      const neighbor = neighborOf(arena, tile, move)
      if (neighbor === -1) continue
      if (distance[neighbor] !== -1) continue // déjà vue, par un chemin au moins aussi court
      if (arena.tiles[neighbor] !== EMPTY || blocked[neighbor] === 1) continue

      distance[neighbor] = next
      // Le premier pas se décide en quittant le départ ; plus loin, on le recopie de case en case.
      firstMove[neighbor] = tile === start ? move : (firstMove[tile] ?? 0)
      queue[count] = neighbor
      count += 1
    }
  }
  return count
}

/**
 * La voisine d'une case dans la direction de numéro `move` (voir `MOVES`), ou -1 si elle est
 * hors de la grille.
 */
function neighborOf(arena: Arena, tile: number, move: number): number {
  const x = tile % arena.width
  switch (move) {
    case 0: // haut
      return tile >= arena.width ? tile - arena.width : -1
    case 1: // bas
      return tile + arena.width < arena.tiles.length ? tile + arena.width : -1
    case 2: // gauche
      return x > 0 ? tile - 1 : -1
    default: // droite
      return x < arena.width - 1 ? tile + 1 : -1
  }
}
